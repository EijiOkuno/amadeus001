import { stopLipSync } from '../hooks/useLipSync'

let audioContext: AudioContext | null = null
let currentSource: AudioBufferSourceNode | null = null

function stopCurrentPlayback() {
  if (!currentSource) return
  try {
    currentSource.stop()
  } catch {
    // already stopped
  }
  currentSource.disconnect()
  currentSource = null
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

export function stopSpeech() {
  stopCurrentPlayback()
  stopLipSync()
}

export function getSharedAudioContext(): AudioContext | null {
  return audioContext
}

export interface SpeakTextOptions {
  onStart?: (durationSec: number, analyser: AnalyserNode) => void
}

export async function speakText(
  text: string,
  options?: SpeakTextOptions,
): Promise<number> {
  const res = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  })

  if (!res.ok) {
    throw new Error('TTS failed')
  }

  const arrayBuffer = await res.arrayBuffer()
  const ctx = await getAudioContext()
  const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0))

  stopCurrentPlayback()

  const source = ctx.createBufferSource()
  source.buffer = audioBuffer
  const analyser = ctx.createAnalyser()
  analyser.fftSize = 256
  analyser.smoothingTimeConstant = 0.5
  source.connect(analyser)
  analyser.connect(ctx.destination)
  currentSource = source

  const startDelaySec = 0.05
  const when = ctx.currentTime + startDelaySec

  await new Promise<void>((resolve) => {
    source.onended = () => {
      if (currentSource === source) {
        currentSource = null
      }
      stopLipSync()
      resolve()
    }

    source.start(when)

    window.setTimeout(() => {
      options?.onStart?.(audioBuffer.duration, analyser)
    }, startDelaySec * 1000)
  })

  return audioBuffer.duration
}
