import { useLive2DStore } from '../stores/live2dStore'
import type { Emotion } from '../types/emotion'
import { EMOTION_TO_EXPRESSION } from '../types/emotion'

export async function setExpression(emotion: Emotion): Promise<void> {
    const model = useLive2DStore.getState().model
    if (!model) return

    const name = EMOTION_TO_EXPRESSION[emotion]
    try {
        await model.expression(name)
    } catch (error) {
        console.error('Expression failed:', name, error)
    }
}

/** expression 名を直接指定（デバッグ用） */
export async function setExpressionByName(name: string): Promise<void> {
    const model = useLive2DStore.getState().model
    if (!model) return
    try {
      await model.expression(name)
    } catch (error) {
      console.error('Expression failed:', name, error)
    }
}

/** MainScreen から呼ぶ用（中身は空で OK） */
export function useExpression() {
    // 初期表情は Live2DViewer で設定
}