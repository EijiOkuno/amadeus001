import { setExpression } from '../hooks/useExpression'
import { speakText } from '../services/elevenlabs'
import { ensureSpeechReady } from '../hooks/useLipSync'
import type { Emotion } from '../types/emotion'
import { animateDialogue } from './dialogueAnimation'

export interface PlayDialogueOptions {
  text: string
  emotion?: Emotion
  onUpdate: (text: string) => void
  abortRef?: { current: AbortController | null }
  isCancelled?: () => boolean
}

export async function playDialogue({
  text,
  emotion = 'neutral',
  onUpdate,
  abortRef,
  isCancelled,
}: PlayDialogueOptions): Promise<void> {
  if (isCancelled?.()) return

  abortRef?.current?.abort()
  await setExpression(emotion)
  if (isCancelled?.()) return

  await ensureSpeechReady()
  if (isCancelled?.()) return

  onUpdate('')

  let typewriterPromise: Promise<void> = Promise.resolve()

  try {
    await speakText(text, {
      isCancelled,
      onStart: (durationSec) => {
        const controller = new AbortController()
        if (abortRef) {
          abortRef.current = controller
        }
        typewriterPromise = animateDialogue(
          text,
          durationSec * 1000,
          onUpdate,
          controller.signal,
        )
      },
    })
    if (isCancelled?.()) return
    await typewriterPromise
    onUpdate(text)
  } catch (error) {
    if (isCancelled?.() || (error instanceof Error && error.message === 'cancelled')) {
      return
    }
    console.error('TTS failed')
    onUpdate(text)
    throw new Error('TTS failed')
  }
}
