export type Emotion = 'neutral' | 'happy' | 'angry' | 'sad' | 'surprised'

export const EMOTION_TO_EXPRESSION: Record<Emotion, string> = {
    neutral: 'Normal',
    happy: 'Smile',
    angry: 'Angry',
    sad: 'Sad',
    surprised: 'Surprised',
}

const VALID_EMOTIONS: Emotion[] = [
    'neutral', 'happy', 'angry', 'sad', 'surprised',
]

export function parseEmotion(value: unknown): Emotion {
    if (typeof value === 'string' && VALID_EMOTIONS.includes(value as Emotion)) {
      return value as Emotion
    }
    return 'neutral'
}