import { useCallback, useEffect, useRef, useState } from 'react'
import { BOOT_DURATION_MS, BOOT_LINES } from './bootLines'
import { BINARY_COLUMNS } from './binaryData'
import './BootScreen.css'

const CANVAS_W = 1920
const CANVAS_H = 1080
const BOOT_AUDIO = '/amadeus/amadeus-typing.mp4'

type Props = {
  onStart?: () => void
  onComplete: () => void
}

type LogEntry =
  | { kind: 'text'; text: string }
  | { kind: 'memory'; text: string }
  | { kind: 'ross'; label: string; showOk: boolean }
  | { kind: 'spacer' }

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function BootScreen({ onStart, onComplete }: Props) {
  const [lines, setLines] = useState<LogEntry[]>([])
  const [started, setStarted] = useState(false)
  const [scale, setScale] = useState({ x: 1, y: 1 })
  const onCompleteRef = useRef(onComplete)
  const onStartRef = useRef(onStart)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const startedRef = useRef(false)

  onCompleteRef.current = onComplete
  onStartRef.current = onStart

  const handleStart = useCallback(() => {
    if (startedRef.current) return
    startedRef.current = true
    setStarted(true)
    onStartRef.current?.()
  }, [])

  useEffect(() => {
    const updateScale = () => {
      setScale({
        x: window.innerWidth / CANVAS_W,
        y: window.innerHeight / CANVAS_H,
      })
    }
    updateScale()
    window.addEventListener('resize', updateScale)
    return () => window.removeEventListener('resize', updateScale)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') handleStart()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleStart])

  useEffect(() => {
    if (!started) return

    let cancelled = false
    setLines([])

    const audio = new Audio(BOOT_AUDIO)
    audioRef.current = audio
    const startTime = performance.now()
    void audio.play()

    async function waitUntil(ms: number) {
      const elapsed = performance.now() - startTime
      if (ms > elapsed) await sleep(ms - elapsed)
    }

    async function run() {
      for (const line of BOOT_LINES) {
        if (cancelled) return

        if (line.type === 'header') {
          await waitUntil(line.at)
          setLines((prev) => [...prev, { kind: 'text', text: line.text }])
          continue
        }

        if (line.type === 'spacer') {
          setLines((prev) => [...prev, { kind: 'spacer' }])
          continue
        }

        if (line.type === 'status') {
          await waitUntil(line.at)
          const pending = line.noOk
            ? `>>${line.text}...`
            : `>>${line.text} ...`
          setLines((prev) => [...prev, { kind: 'text', text: pending }])
          if (line.noOk) continue
          if (line.okAt != null) {
            await waitUntil(line.okAt)
            setLines((prev) => {
              const next = [...prev]
              next[next.length - 1] = { kind: 'text', text: `>>${line.text} ... OK` }
              return next
            })
          }
          continue
        }

        if (line.type === 'memory') {
          await waitUntil(line.at)
          const steps = 40
          const stepMs = line.duration / steps
          for (let i = 0; i <= steps; i++) {
            if (cancelled) return
            const value = Math.floor((line.target * i) / steps)
            const text = `>>Memory Initialize ${value}/${line.target}MBBytes`
            setLines((prev) => {
              const next = [...prev]
              const last = next[next.length - 1]
              if (last?.kind === 'memory') {
                next[next.length - 1] = { kind: 'memory', text }
              } else {
                next.push({ kind: 'memory', text })
              }
              return next
            })
            await sleep(stepMs)
          }
          continue
        }

        if (line.type === 'plain') {
          await waitUntil(line.at)
          setLines((prev) => [...prev, { kind: 'text', text: line.text }])
          continue
        }

        if (line.type === 'ross') {
          await waitUntil(line.at)
          setLines((prev) => [...prev, { kind: 'ross', label: line.label, showOk: false }])
          if (line.noOk) continue
          if (line.okAt != null) {
            await waitUntil(line.okAt)
            setLines((prev) => {
              const next = [...prev]
              const last = next[next.length - 1]
              if (last?.kind === 'ross') {
                next[next.length - 1] = { ...last, showOk: true }
              }
              return next
            })
          }
        }
      }

      await waitUntil(BOOT_DURATION_MS)
      if (!cancelled) onCompleteRef.current()
    }

    void run()
    return () => {
      cancelled = true
      audio.pause()
      audioRef.current = null
    }
  }, [started])

  return (
    <div className="boot-screen" onClick={handleStart}>
      <div
        className="boot-screen__canvas"
        style={{
          width: CANVAS_W,
          height: CANVAS_H,
          transform: `scale(${scale.x}, ${scale.y})`,
        }}
      >
        {!started && (
          <div className="boot-screen__prompt">Click or Press Enter</div>
        )}

        {started && (
          <div className="boot-screen__log">
            {lines.map((line, i) => {
              if (line.kind === 'spacer') {
                return <div key={i} className="boot-screen__log-spacer" aria-hidden="true" />
              }
              if (line.kind === 'ross') {
                return (
                  <div key={i} className="boot-screen__ross-line">
                    <span className="boot-screen__ross-label">{line.label}</span>
                    {line.showOk && <span className="boot-screen__ross-ok">[ OK ]</span>}
                  </div>
                )
              }
              return (
                <div key={i} className="boot-screen__log-line">
                  {line.text}
                </div>
              )
            })}
          </div>
        )}

        {started && BINARY_COLUMNS.map((col, ci) => (
          <pre
            key={ci}
            className="boot-screen__binary-col"
            style={{ left: col.left, top: col.top }}
          >
            {col.lines.map((row, ri) => (
              <div key={ri}>{row}</div>
            ))}
          </pre>
        ))}
      </div>
    </div>
  )
}
