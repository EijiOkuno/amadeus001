import { useEffect } from 'react'
import * as PIXI from 'pixi.js'
import type { Live2DModel } from 'pixi-live2d-display/cubism4'
import type { Cubism4InternalModel } from 'pixi-live2d-display/cubism4'
import { useLive2DStore } from '../stores/live2dStore'
import { PAUSE_HOLD_SEC, POST_SPEECH_TAIL_SEC } from '../constants/speech'
import {
  buildSpeechTimeline,
  isInPunctuationHoldWindow,
  type SpeechTimeline,
} from '../utils/speechTimeline'
import { updateSway } from './useSway'
import { updateBreath } from './useBreath'

const MOUTH_OPEN_PARAM = 'PARAM_MOUTH_OPEN_Y'
/** idle / 揺れ / マウス追従を上書きして正面を向かせる */
const FACE_FORWARD_PARAMS = [
  'PARAM_ANGLE_X',
  'PARAM_ANGLE_Y',
  'PARAM_ANGLE_Z',
  'PARAM_EYE_BALL_X',
  'PARAM_EYE_BALL_Y',
] as const
const ATTACK = 0.72
const RELEASE = 0.48
const MIN_OPEN = 0.12
const MAX_OPEN = 0.78
const LIP_PULSE_SPEED = 18
const PATCH_MARK = Symbol('lipSyncPatch')

type LipPhase = 'off' | 'prelead' | 'playing' | 'tail'

let analyser: AnalyserNode | null = null
let timeData: Uint8Array<ArrayBuffer> | null = null
let lipPhase: LipPhase = 'off'
let lipSyncSession = 0
let speakStartedAt = 0
let phaseEndsAt = 0
let preLeadSec = 0
let mouthOpen = 0
let tickerInstalled = false
let getAudioContext: (() => AudioContext | null) | null = null
let audioStartContextTime = 0
let speechTimeline: SpeechTimeline | null = null
let playbackStartedAtMs = 0

type PatchedInternalModel = Cubism4InternalModel & {
  [PATCH_MARK]?: boolean
}

function getActiveModel(): Live2DModel | null {
  const model = useLive2DStore.getState().model
  if (model && !model.destroyed) {
    return model
  }
  return null
}

function setMouthOpen(openY: number, model = getActiveModel()) {
  if (!model?.internalModel) return

  const coreModel = (model.internalModel as Cubism4InternalModel).coreModel
  coreModel.setParameterValueById(MOUTH_OPEN_PARAM, openY)
}

/** 顔・目線を正面（こちら）に固定。口パラメータは触らない */
function lockFaceForward(model: Live2DModel) {
  if (!model.internalModel) return

  const internal = model.internalModel as Cubism4InternalModel
  const coreModel = internal.coreModel

  for (const id of FACE_FORWARD_PARAMS) {
    coreModel.setParameterValueById(id, 0)
  }

  internal.focusController.focus(0, 0, true)
}

function measureAudioLevel(): number {
  if (!analyser || !timeData) return 0

  analyser.getByteTimeDomainData(timeData)

  let peak = 0
  let sumSq = 0
  for (let i = 0; i < timeData.length; i++) {
    const sample = (timeData[i] - 128) / 128
    const abs = Math.abs(sample)
    if (abs > peak) peak = abs
    sumSq += sample * sample
  }
  const rms = Math.sqrt(sumSq / timeData.length)
  const raw = Math.max(rms * 8, peak * 5)
  return Math.min(1, Math.pow(raw, 0.55))
}

function syllablePulse(): number {
  const elapsed = (performance.now() - speakStartedAt) / 1000
  const fast = (Math.sin(elapsed * LIP_PULSE_SPEED) * 0.5 + 0.5) ** 1.05
  const slow = Math.sin(elapsed * 4.5) * 0.1 + 0.9
  return fast * slow
}

function getAudioElapsedSec(): number {
  const ctx = getAudioContext?.()
  if (ctx && audioStartContextTime > 0) {
    return Math.max(0, ctx.currentTime - audioStartContextTime)
  }
  if (playbackStartedAtMs > 0) {
    return (performance.now() - playbackStartedAtMs) / 1000
  }
  return 0
}

function isSpeechActive(): boolean {
  if (lipPhase === 'off') return false
  if (lipPhase === 'playing') return true
  if (lipPhase === 'tail') return performance.now() < phaseEndsAt
  // prelead: duration 依存の期限切れで止めない
  return true
}

function syncAudioStart() {
  if (lipPhase !== 'prelead') return

  const ctx = getAudioContext?.()
  if (!ctx || audioStartContextTime <= 0) return

  if (ctx.currentTime >= audioStartContextTime) {
    markAudioPlaybackStarted()
  }
}

function applyMouthAnimation(model = getActiveModel()) {
  syncAudioStart()

  if (!isSpeechActive()) {
    if (mouthOpen > 0.001) {
      mouthOpen *= 0.65
      setMouthOpen(mouthOpen, model)
    } else if (lipPhase !== 'off') {
      lipPhase = 'off'
      speechTimeline = null
      playbackStartedAtMs = 0
    }
    return
  }

  const pulse = syllablePulse()
  const level = measureAudioLevel()
  const elapsed = (performance.now() - speakStartedAt) / 1000
  const inPreLead = lipPhase === 'prelead'
  const audioElapsed = getAudioElapsedSec()
  const inPunctuationHold =
    speechTimeline !== null &&
    isInPunctuationHoldWindow(audioElapsed, speechTimeline, PAUSE_HOLD_SEC)

  let depth: number

  if (inPreLead) {
    const prep = preLeadSec > 0 ? Math.min(1, elapsed / preLeadSec) : 1
    depth = 0.3 + prep * 0.35 + pulse * 0.3
  } else if (lipPhase === 'playing' || inPunctuationHold) {
    // 再生中・句読点直後 PAUSE_HOLD 秒は無音でも口パク継続
    depth = 0.52 + pulse * 0.48
  } else {
    depth = 0.5 + level * 0.25 + pulse * 0.35
  }

  const targetOpen = MIN_OPEN + (MAX_OPEN - MIN_OPEN) * pulse * depth
  const smooth = targetOpen > mouthOpen ? ATTACK : RELEASE
  mouthOpen = mouthOpen * (1 - smooth) + targetOpen * smooth
  setMouthOpen(mouthOpen, model)
}

function tickLipSync() {
  if (lipPhase === 'off') return
  const model = getActiveModel()
  if (!model) return
  patchModelUpdate(model)
  applyMouthAnimation(model)
}

function installLipSyncTicker() {
  if (tickerInstalled) return
  tickerInstalled = true
  PIXI.Ticker.shared.add(tickLipSync)
}

export function patchModelUpdate(model: Live2DModel) {
  if (model.destroyed || !model.internalModel) return

  const internal = model.internalModel as PatchedInternalModel
  if (internal[PATCH_MARK]) return

  const originalUpdate = internal.update.bind(internal)
  const originalDraw = internal.draw.bind(internal)

  internal.update = (dt, now) => {
    originalUpdate(dt, now)
    updateSway(dt)
    updateBreath(dt)
    if (lipPhase !== 'off') {
      applyMouthAnimation(model)
    }
    lockFaceForward(model)
  }

  internal.draw = (gl) => {
    if (lipPhase !== 'off') {
      applyMouthAnimation(model)
    }
    lockFaceForward(model)
    originalDraw(gl)
  }

  internal[PATCH_MARK] = true
}

export async function ensureSpeechReady(): Promise<boolean> {
  const deadline = Date.now() + 10000

  while (Date.now() < deadline) {
    const model = getActiveModel()
    if (model) {
      patchModelUpdate(model)
      installLipSyncTicker()
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      })
      return true
    }
    await new Promise((resolve) => window.setTimeout(resolve, 50))
  }

  return false
}

/** 口パク準備（音声の PRE_SPEECH_LEAD 秒前） */
export function startLipSync(
  nextAnalyser: AnalyserNode,
  durationSec: number,
  leadSec = 0,
  text = '',
): number {
  lipSyncSession += 1
  const session = lipSyncSession

  analyser = nextAnalyser
  analyser.fftSize = 512
  analyser.smoothingTimeConstant = 0.05
  timeData = new Uint8Array(analyser.fftSize) as Uint8Array<ArrayBuffer>
  mouthOpen = 0
  preLeadSec = leadSec
  speechTimeline = text ? buildSpeechTimeline(text, durationSec) : null
  playbackStartedAtMs = 0

  const model = getActiveModel()
  if (model) {
    patchModelUpdate(model)
  }
  installLipSyncTicker()

  speakStartedAt = performance.now()
  lipPhase = 'prelead'
  phaseEndsAt = Number.MAX_SAFE_INTEGER

  return session
}

/** 音声開始時刻を AudioContext に紐づける */
export function bindAudioSchedule(
  contextGetter: () => AudioContext | null,
  startContextTime: number,
) {
  getAudioContext = contextGetter
  audioStartContextTime = startContextTime
  syncAudioStart()
}

export function clearAudioSchedule() {
  getAudioContext = null
  audioStartContextTime = 0
}

export function markAudioPlaybackStarted() {
  if (lipPhase !== 'prelead' && lipPhase !== 'playing') return
  lipPhase = 'playing'
  playbackStartedAtMs = performance.now()
}

/** source.onended のみが再生終了の正 */
export function markAudioPlaybackEnded() {
  clearAudioSchedule()
  lipPhase = 'tail'
  phaseEndsAt = performance.now() + POST_SPEECH_TAIL_SEC * 1000
}

export function stopLipSync(session?: number) {
  if (session !== undefined && session !== lipSyncSession) return

  lipPhase = 'off'
  phaseEndsAt = 0
  preLeadSec = 0
  speechTimeline = null
  playbackStartedAtMs = 0
  clearAudioSchedule()
  analyser = null
  timeData = null
  mouthOpen = 0
  setMouthOpen(0)
}

/** MainScreen で呼ぶ */
export function useLipSync() {
  useEffect(() => {
    installLipSyncTicker()

    const unsubscribe = useLive2DStore.subscribe((state) => {
      if (state.model) {
        patchModelUpdate(state.model)
      }
    })

    const model = getActiveModel()
    if (model) {
      patchModelUpdate(model)
    }

    return () => {
      unsubscribe()
    }
  }, [])
}
