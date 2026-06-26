import { Live2DViewer } from '../Live2D/Live2DViewer'
import { Chat } from '../Chat/Chat'
import './MainScreen.css'
import { useLipSync } from '../../hooks/useLipSync'
import { useSway } from '../../hooks/useSway'
import { useBreath } from '../../hooks/useBreath'
import { useExpression } from '../../hooks/useExpression'

export function MainScreen() {
    useLipSync()
    useSway()
    useBreath()
    useExpression()
    return (
      <div className='main-screen'>
        <Live2DViewer />
        <Chat />
      </div>
    )
}