import axios from 'axios'

export async function sendChatMessage(message: string): Promise<string> {
    const { data } = await axios.post('/api/chat', {
        message,
    })
    return data.text
}