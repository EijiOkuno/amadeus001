import { useRef } from 'react'
import './AmadeusLogo.css'

type Props = {
  onComplete: () => void
  muted?: boolean
}

export function AmadeusLogo({ onComplete, muted = true }: Props) {
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  return (
    <div className="amadeus-logo">
      <video
        className="amadeus-logo__video"
        autoPlay
        muted={muted}
        playsInline
        onEnded={() => onCompleteRef.current()}
        onError={() => onCompleteRef.current()}
      >
        <source src="/amadeus/amadeus-logo.webm" type="video/webm" />
      </video>
    </div>
  )
}
