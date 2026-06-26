export type Emotion = 'neutral' | 'happy' | 'angry' | 'sad' | 'surprised'

export const EMOTION_TO_EXPRESSION: Record<Emotion, string> = {
    neutral: 'Normal',
    happy: 'Smile',
    angry: 'Angry',
    sad: 'Sad',
    surprised: 'Surprised',
}

export function detectEmotionFromText(text: string): Emotion {
    const lowerText = text.toLowerCase()

    if (/怒|むか|イラ|許せ|ふざけ|嫌い|うるさ/.test(lowerText)) return 'angry'
    if (/悲|寂|つら|辛|泣|残念|ごめん|すみません/.test(lowerText)) return 'sad'
    if (/驚|びっくり|えっ|まさか|本当/.test(lowerText)) return 'surprised'
    if (/嬉|ありがと|楽し|笑|素敵|最高|良い|いいね|happy|smile/.test(lowerText)) return 'happy'

    return 'neutral'
}