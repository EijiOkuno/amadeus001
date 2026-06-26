import { charSpeechWeight } from './speechTimeline'

function buildWeightPrefix(text: string): { weights: number[]; total: number } {
  const weights = [...text].map(charSpeechWeight)
  const total = weights.reduce((sum, w) => sum + w, 0)
  return { weights, total }
}

export function animateDialogue(
  fullText: string,
  durationMs: number,
  onUpdate: (text: string) => void,
  signal?: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'))
      return
    }

    const { weights, total } = buildWeightPrefix(fullText)
    const start = performance.now()
    let frameId = 0

    const onAbort = () => {
      cancelAnimationFrame(frameId)
      reject(new DOMException('Aborted', 'AbortError'))
    }

    signal?.addEventListener('abort', onAbort, { once: true })

    const tick = () => {
      if (signal?.aborted) return

      const elapsed = performance.now() - start
      const progress = Math.min(elapsed / durationMs, 1)
      const targetWeight = total * progress

      let cumulative = 0
      let charCount = 0
      for (let i = 0; i < weights.length; i++) {
        cumulative += weights[i]
        if (cumulative >= targetWeight) {
          charCount = i + 1
          break
        }
      }
      if (progress >= 1) {
        charCount = fullText.length
      }

      onUpdate(fullText.slice(0, charCount))

      if (progress < 1) {
        frameId = requestAnimationFrame(tick)
      } else {
        onUpdate(fullText)
        signal?.removeEventListener('abort', onAbort)
        resolve()
      }
    }

    frameId = requestAnimationFrame(tick)
  })
}
