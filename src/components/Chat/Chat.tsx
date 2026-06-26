import { useEffect, useRef, useState } from 'react'
import { useChatStore } from '../../stores/chatStore'
import { sendChatMessage } from '../../services/gemini'
import { stopSpeech } from '../../services/elevenlabs'
import { playDialogue } from '../../utils/playDialogue'
import { waitForLive2DModel } from '../../utils/waitForLive2DModel'
import { INTRO_DIALOGUE } from '../../constants/intro'
import { useMobileViewportLock } from '../../hooks/useMobileViewportLock'
import { isMobileViewport } from '../../utils/isMobileViewport'
import './Chat.css'
export function Chat() {
  const [input, setInput] = useState('')
  const [dialogueText, setDialogueText] = useState('')
  const [isIntroPlaying, setIsIntroPlaying] = useState(true)
  const { isLoading, addMessage, setLoading } = useChatStore()
  const animAbortRef = useRef<AbortController | null>(null)
  const introRunRef = useRef(0)
  const dialogueBoxRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const box = dialogueBoxRef.current
    if (!box) return
    box.scrollTop = box.scrollHeight
  }, [dialogueText])

  useEffect(() => {
    const runId = ++introRunRef.current
    let cancelled = false

    void (async () => {
      const model = await waitForLive2DModel()
      if (cancelled || runId !== introRunRef.current) return

      if (!model) {
        setDialogueText('…')
        setIsIntroPlaying(false)
        return
      }

      try {
        await playDialogue({
          text: INTRO_DIALOGUE,
          emotion: 'neutral',
          onUpdate: (text) => {
            if (!cancelled && runId === introRunRef.current) {
              setDialogueText(text)
            }
          },
          abortRef: animAbortRef,
          isCancelled: () => cancelled || runId !== introRunRef.current,
        })
      } catch {
        if (!cancelled && runId === introRunRef.current) {
          setDialogueText(INTRO_DIALOGUE)
        }
      } finally {
        if (!cancelled && runId === introRunRef.current) {
          setIsIntroPlaying(false)
        }
      }
    })()

    return () => {
      cancelled = true
      animAbortRef.current?.abort()
    }
  }, [])

  const handleSend = async () => {
    const text = input.trim()
    if (!text || isLoading || isIntroPlaying) return

    animAbortRef.current?.abort()
    stopSpeech()
    setInput('')
    addMessage('user', text)
    setDialogueText('')
    setLoading(true)

    try {
      const { text: replyText, emotion } = await sendChatMessage(text)
      addMessage('assistant', replyText)

      try {
        await playDialogue({
          text: replyText,
          emotion,
          onUpdate: setDialogueText,
          abortRef: animAbortRef,
        })
      } catch {
        setDialogueText(replyText)
      }
    } catch {
      addMessage('assistant', 'エラーが発生しました。')
      setDialogueText('エラーが発生しました。')
      try {
        await playDialogue({
          text: 'エラーが発生しました。',
          emotion: 'neutral',
          onUpdate: setDialogueText,
          abortRef: animAbortRef,
        })
      } catch {
        // keep text on screen
      }
    } finally {
      setLoading(false)
    }
  }

  const sendDisabled = isLoading || isIntroPlaying
  const inputDisabled = isLoading

  useMobileViewportLock(true)

  const handleInputFocus = () => {
    if (!isMobileViewport()) return
    const lock = () => {
      window.scrollTo(0, 0)
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
    }
    lock()
    requestAnimationFrame(lock)
    window.setTimeout(lock, 50)
    window.setTimeout(lock, 150)
  }
  return (
    <div className="chat-overlay">
      <div className="dialogue-box" ref={dialogueBoxRef}>
        <p className="dialogue-text">{dialogueText}</p>
      </div>
      <div className="chat-input-bar">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onFocus={handleInputFocus}
          onKeyDown={(e) => e.key === 'Enter' && !sendDisabled && handleSend()}
          placeholder={isIntroPlaying ? '再生中...' : 'メッセージを入力...'}
          disabled={inputDisabled}
          autoComplete="off"
          enterKeyHint="send"
        />
        <button type="button" onClick={handleSend} disabled={sendDisabled}>
          {isIntroPlaying ? '...' : isLoading ? '...' : 'SEND'}
        </button>
      </div>
    </div>
  )
}
