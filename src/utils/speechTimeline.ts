const PUNCTUATION = /[、。！？…]/

export function charSpeechWeight(char: string): number {
  if (char === '\n') return 0
  if (PUNCTUATION.test(char)) return 0.5
  return 1
}

export interface SpeechTimeline {
  durationSec: number
  /** 音声内での各句読点の位置（秒） */
  punctuationTimesSec: number[]
}

export function buildSpeechTimeline(
  text: string,
  durationSec: number,
): SpeechTimeline {
  const chars = [...text]
  const weights = chars.map(charSpeechWeight)
  const total = weights.reduce((sum, weight) => sum + weight, 0) || 1

  const punctuationTimesSec: number[] = []
  let cumulative = 0

  for (let i = 0; i < chars.length; i++) {
    cumulative += weights[i]
    if (PUNCTUATION.test(chars[i])) {
      punctuationTimesSec.push((cumulative / total) * durationSec)
    }
  }

  return { durationSec, punctuationTimesSec }
}

/** 現在位置が句読点直後の無音ホールド区間内か */
export function isInPunctuationHoldWindow(
  elapsedSec: number,
  timeline: SpeechTimeline,
  holdSec: number,
): boolean {
  return timeline.punctuationTimesSec.some(
    (pTime) => elapsedSec >= pTime && elapsedSec < pTime + holdSec,
  )
}
