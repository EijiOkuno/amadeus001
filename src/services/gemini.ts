import axios from 'axios'
import type { Emotion } from '../types/emotion'

export interface ChatResponse {
    text: string
    emotion: Emotion
}

export async function sendChatMessage(message: string): Promise<ChatResponse> {
    const { data } = await axios.post('/api/chat', {
        message,
    })
    
    return {
        text: data.text,
        emotion: data.emotion ?? 'neutral',
    }
}