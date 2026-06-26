import { useRef, useState } from 'react'
import { useChatStore } from '../../stores/chatStore'
import { sendChatMessage } from '../../services/gemini'
import { speakText, stopSpeech } from '../../services/elevenlabs'
import { animateDialogue } from '../../utils/dialogueAnimation'
import { startLipSync } from '../../hooks/useLipSync'
import { setExpression } from '../../hooks/useExpression'
import { detectEmotionFromText } from '../../types/emotion'
import './Chat.css'

export function Chat() {
  const [input, setInput] = useState('')
  const [dialogueText, setDialogueText] = useState('…')
  const { isLoading, addMessage, setLoading } = useChatStore()
  const animAbortRef = useRef<AbortController | null>(null)

  const handleSend = async () => {
    const text = input.trim()
    if (!text || isLoading) return

    animAbortRef.current?.abort()
    stopSpeech()
    setInput('')
    addMessage('user', text)
    setDialogueText('')
    setLoading(true)

    try {
      const reply = await sendChatMessage(text)
      addMessage('assistant', reply)

      const emotion = detectEmotionFromText(reply)
      await setExpression(emotion)

      let typewriterPromise: Promise<void> = Promise.resolve()

      try {
        await speakText(reply, {
          onStart: (durationSec, analyser) => {
            startLipSync(analyser)
            animAbortRef.current = new AbortController()
            typewriterPromise = animateDialogue(
              reply,
              durationSec * 1000,
              setDialogueText,
              animAbortRef.current.signal,
            )
          },
        })
        await typewriterPromise
        setDialogueText(reply)
      } catch {
        console.error('TTS failed')
        setDialogueText(reply)
      }
    } catch {
      addMessage('assistant', 'エラーが発生しました。')
      setDialogueText('エラーが発生しました。')
      await setExpression('neutral')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="chat-overlay">
      <div className="dialogue-box">
        <p className="dialogue-text">{dialogueText}</p>
      </div>
      <div className="chat-input-bar">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="メッセージを入力..."
          disabled={isLoading}
        />
        <button type="button" onClick={handleSend} disabled={isLoading}>
          {isLoading ? '...' : 'SEND'}
        </button>
      </div>
    </div>
  )
}
