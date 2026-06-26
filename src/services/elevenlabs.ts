import {
  bindAudioSchedule,
  clearAudioSchedule,
  ensureSpeechReady,
  markAudioPlaybackEnded,
  markAudioPlaybackStarted,
  startLipSync,
  stopLipSync,
} from '../hooks/useLipSync'
import { PRE_SPEECH_LEAD_SEC, SPEECH_SPEED } from '../constants/speech'

let audioContext: AudioContext | null = null
let currentSource: AudioBufferSourceNode | null = null
let playbackGeneration = 0

function stopCurrentPlayback() {
  if (!currentSource) return

  const source = currentSource
  currentSource = null

  try {
    source.stop()
  } catch {
    // already stopped
  }
  source.disconnect()
}

async function getAudioContext(): Promise<AudioContext> {
  if (!audioContext) {
    audioContext = new AudioContext()
  }
  if (audioContext.state === 'suspended') {
    await audioContext.resume()
  }
  return audioContext
}

/** Boot 画面のクリック時に呼び、TTS 用 AudioContext を解放する */
export async function unlockAudio(): Promise<void> {
  const ctx = await getAudioContext()
  const buffer = ctx.createBuffer(1, 1, ctx.sampleRate)
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.connect(ctx.destination)
  source.start()
}

export function stopSpeech() {
  playbackGeneration += 1
  stopCurrentPlayback()
  stopLipSync()
}

export function getSharedAudioContext(): AudioContext | null {
  return audioContext
}

export interface SpeakTextOptions {
  onStart?: (durationSec: number) => void
  isCancelled?: () => boolean
}

export async function speakText(
  text: string,
  options?: SpeakTextOptions,
): Promise<number> {
  const generation = playbackGeneration + 1
  playbackGeneration = generation

  const res = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, speed: SPEECH_SPEED }),
  })

  if (!res.ok) {
    throw new Error('TTS failed')
  }

  if (options?.isCancelled?.() || generation !== playbackGeneration) {
    throw new Error('cancelled')
  }

  const arrayBuffer = await res.arrayBuffer()
  const ctx = await getAudioContext()
  const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0))

  if (options?.isCancelled?.() || generation !== playbackGeneration) {
    throw new Error('cancelled')
  }

  stopCurrentPlayback()
  stopLipSync()

  const ready = await ensureSpeechReady()
  if (!ready) {
    throw new Error('Live2D model not ready')
  }

  if (options?.isCancelled?.() || generation !== playbackGeneration) {
    throw new Error('cancelled')
  }

  const source = ctx.createBufferSource()
  source.buffer = audioBuffer

  const analyser = ctx.createAnalyser()
  const analyserGain = ctx.createGain()
  analyserGain.gain.value = 3
  source.connect(ctx.destination)
  source.connect(analyserGain)
  analyserGain.connect(analyser)

  currentSource = source

  await ctx.resume()

  const startDelaySec = 0.05
  const audioStartSec = PRE_SPEECH_LEAD_SEC + startDelaySec
  const when = ctx.currentTime + audioStartSec

  startLipSync(analyser, audioBuffer.duration, PRE_SPEECH_LEAD_SEC, text)
  bindAudioSchedule(() => ctx, when)

  await new Promise<void>((resolve, reject) => {
    let startPollId = 0
    let startNotified = false

    const notifyStart = () => {
      if (startNotified) return
      startNotified = true
      markAudioPlaybackStarted()
      options?.onStart?.(audioBuffer.duration)
    }

    const stopStartPoll = () => {
      if (startPollId) {
        cancelAnimationFrame(startPollId)
        startPollId = 0
      }
    }

    const pollAudioStart = () => {
      if (generation !== playbackGeneration) return
      if (ctx.currentTime >= when - 0.02) {
        notifyStart()
        return
      }
      startPollId = requestAnimationFrame(pollAudioStart)
    }

    source.onended = () => {
      stopStartPoll()
      if (currentSource === source) {
        currentSource = null
      }
      markAudioPlaybackEnded()
      resolve()
    }

    source.start(when)
    startPollId = requestAnimationFrame(pollAudioStart)

    window.setTimeout(() => {
      if (generation !== playbackGeneration) {
        stopStartPoll()
        clearAudioSchedule()
        reject(new Error('cancelled'))
        return
      }
      notifyStart()
    }, audioStartSec * 1000 + 500)
  })

  return audioBuffer.duration
}
