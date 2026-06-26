import { useEffect } from 'react'
import type { Live2DModel } from 'pixi-live2d-display/cubism4'
import type { Cubism4InternalModel } from 'pixi-live2d-display/cubism4'
import { useLive2DStore } from '../stores/live2dStore'
import { updateSway } from './useSway'
import { updateBreath } from './useBreath'

const MOUTH_PARAM = 'PARAM_MOUTH_OPEN_Y'
const SMOOTHING = 0.35
const SENSITIVITY = 4

let analyser: AnalyserNode | null = null
let dataArray: Uint8Array<ArrayBuffer> | null = null
let mouthValue = 0
let patchedModel: Live2DModel | null = null

function setMouthOpen(value: number) {
  const model = useLive2DStore.getState().model
  if (!model?.internalModel) return

  const coreModel = (model.internalModel as Cubism4InternalModel).coreModel
  coreModel.setParameterValueById(MOUTH_PARAM, value)
}

function updateMouthFromAudio() {
  if (!analyser || !dataArray) return

  analyser.getByteTimeDomainData(dataArray)

  let sum = 0
  for (let i = 0; i < dataArray.length; i++) {
    const sample = (dataArray[i] - 128) / 128
    sum += sample * sample
  }

  const rms = Math.sqrt(sum / dataArray.length)
  const target = Math.min(1, rms * SENSITIVITY)
  mouthValue = mouthValue * (1 - SMOOTHING) + target * SMOOTHING

  setMouthOpen(mouthValue)
}

export function patchModelUpdate(model: Live2DModel) {
  if (patchedModel === model) return

  const internal = model.internalModel as Cubism4InternalModel
  const originalUpdate = internal.update.bind(internal)

  internal.update = (dt, now) => {
    originalUpdate(dt, now)
    updateMouthFromAudio()  // 口パク（音声時）
    updateSway(dt)          // 横揺れ（常時）
    updateBreath(dt)        // 呼吸（常時）
  }

  patchedModel = model
}

export function startLipSync(nextAnalyser: AnalyserNode) {
  const model = useLive2DStore.getState().model
  if (model) {
    patchModelUpdate(model)
  }

  analyser = nextAnalyser
  dataArray = new Uint8Array(analyser.fftSize)
  mouthValue = 0
}

export function stopLipSync() {
  analyser = null
  dataArray = null
  mouthValue = 0
  setMouthOpen(0)
}

/** MainScreen で呼ぶ。アンマウント時に口パクを止める */
export function useLipSync() {
  useEffect(() => () => stopLipSync(), [])
}
