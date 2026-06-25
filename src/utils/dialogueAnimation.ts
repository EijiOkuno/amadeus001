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
      const charCount = Math.floor(fullText.length * progress)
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
