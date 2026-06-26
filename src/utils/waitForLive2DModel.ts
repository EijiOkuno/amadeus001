import { patchModelUpdate } from '../hooks/useLipSync'
import { useLive2DStore } from '../stores/live2dStore'
import type { Live2DModel } from 'pixi-live2d-display/cubism4'

function waitFrames(count: number): Promise<void> {
  return new Promise((resolve) => {
    let remaining = count
    const step = () => {
      remaining -= 1
      if (remaining <= 0) {
        resolve()
        return
      }
      requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  })
}

function isModelOnStage(model: Live2DModel): boolean {
  return !model.destroyed && model.parent !== null
}

/** Strict Mode でも安定するまでモデル出現を待つ */
export function waitForLive2DModel(timeoutMs = 15000): Promise<Live2DModel | null> {
  return new Promise((resolve) => {
    const deadline = Date.now() + timeoutMs

    const check = () => {
      const model = useLive2DStore.getState().model
      if (model && isModelOnStage(model)) {
        patchModelUpdate(model)
        void waitFrames(3).then(() => {
          const current = useLive2DStore.getState().model
          if (current && isModelOnStage(current) && !current.destroyed) {
            patchModelUpdate(current)
            resolve(current)
          } else if (Date.now() < deadline) {
            window.setTimeout(check, 50)
          } else {
            resolve(null)
          }
        })
        return
      }
      if (Date.now() >= deadline) {
        resolve(null)
        return
      }
      window.setTimeout(check, 50)
    }

    check()
  })
}
