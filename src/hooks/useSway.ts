import { useLive2DStore } from "../stores/live2dStore"
import type { Cubism4InternalModel } from "pixi-live2d-display/cubism4"

const SWAY_PARAM = 'PARAM_ANGLE_X'
const SPEED = 2.0        // 揺れの速さ
const AMPLITUDE = 4    // 揺れ幅

let elapsedMs = 0

export function updateSway(dtMs: number) {
  const model = useLive2DStore.getState().model
  if (!model?.internalModel) return

  elapsedMs += dtMs
  const elapsedSec = elapsedMs / 1000
  const sway = Math.sin(elapsedSec * SPEED) * AMPLITUDE

  const coreModel = (model.internalModel as Cubism4InternalModel).coreModel
  // 既存の角度に「加算」する方が idle モーションと共存しやすい
  coreModel.addParameterValueById(SWAY_PARAM, sway)
}

export function useSway() {
  // 特にクリーンアップ不要（常時動作）
}