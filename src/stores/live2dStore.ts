import { create } from 'zustand'
import type { Live2DModel } from 'pixi-live2d-display/cubism4'

interface Live2DStore {
    model: Live2DModel | null
    setModel: (model: Live2DModel) => void
    clearModel: () => void
}

export const useLive2DStore = create<Live2DStore>((set) => ({
    model: null,
    setModel: (model) => set({ model }),
    clearModel: () => set({ model: null }),
}))
