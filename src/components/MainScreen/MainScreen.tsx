import { Live2DViewer } from '../Live2D/Live2DViewer'
import { Chat } from '../Chat/Chat'
import './MainScreen.css'
import { useLipSync } from '../../hooks/useLipSync'
import { useSway } from '../../hooks/useSway'

export function MainScreen() {
    useLipSync()
    useSway()
    return (
      <div className='main-screen'>
        <Live2DViewer />
        <Chat />
      </div>
    )
}