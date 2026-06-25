import { Live2DViewer } from '../Live2D/Live2DViewer'
import { Chat } from '../Chat/Chat'
import './MainScreen.css'

export function MainScreen() {
    return (
        <div className='main-screen'>
            <Live2DViewer/>
            <Chat/>
        </div>
    )
}