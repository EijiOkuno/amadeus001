import { useLive2DStore } from "../stores/live2dStore"
import type { Cubism4InternalModel } from "pixi-live2d-display/cubism4"

const BREATH_PARAM = 'PARAM_BODY_ANGLE_X'
const SPEED = 1.0
const AMPLITUDE = 3

let elapsedMs = 0

export function updateBreath(dtMs: number) {
    const model = useLive2DStore.getState().model
    if (!model?.internalModel) return

    elapsedMs += dtMs
    const elapsedSec = elapsedMs / 1000
    const breath = Math.sin(elapsedSec * SPEED) * AMPLITUDE

    const coreModel = (model.internalModel as Cubism4InternalModel).coreModel
    coreModel.addParameterValueById(BREATH_PARAM, breath)
}

export function useBreath() {
    // クリーンアップ不要（常時動作）
}
