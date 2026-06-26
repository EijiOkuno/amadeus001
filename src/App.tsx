import { unlockAudio } from './services/elevenlabs'
import './App.css'
import { BootScreen } from './components/BootScreen/BootScreen'
import { AmadeusLogo } from './components/AmadeusLogo/AmadeusLogo'
import { MainScreen } from './components/MainScreen/MainScreen'
import { useState } from 'react'

type Phase = 'boot' | 'logo' | 'main'

function App() {
  const [phase, setPhase] = useState<Phase>('boot')
  const [soundUnlocked, setSoundUnlocked] = useState(false)

  return (
    <div className="app">
      {phase === 'boot' && (
        <BootScreen
          onStart={() => {
            setSoundUnlocked(true)
            void unlockAudio()
          }}
          onComplete={() => setPhase('logo')}
        />
      )}
      {phase === 'logo' && (
        <AmadeusLogo
          muted={!soundUnlocked}
          onComplete={() => setPhase('main')}
        />
      )}
      {phase === 'main' && <MainScreen />}
    </div>
  )
}

export default App
