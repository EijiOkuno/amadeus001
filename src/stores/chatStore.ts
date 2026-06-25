import { create } from 'zustand'
import type { Message } from '../types/chat'

interface ChatStore {
    messages: Message[]
    isLoading: boolean
    addMessage: (role: Message['role'], content: string) => void
    setLoading: (loading: boolean) => void
}

export const useChatStore = create<ChatStore>((set) => ({
    messages: [],
    isLoading: false,
    addMessage: (role, content) =>
        set((state) => ({
            messages: [
                ...state.messages,
                {
                    id: crypto.randomUUID(),
                    role,
                    content,
                    createdAt: Date.now(),
                },
            ],
        })),
    setLoading: (isLoading) => set({ isLoading }),
}))   