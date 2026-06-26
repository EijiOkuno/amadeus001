import { useEffect, useRef } from 'react'
import * as PIXI from 'pixi.js'
import { Application } from 'pixi.js'
import { Live2DModel } from 'pixi-live2d-display/cubism4'
import './Live2DViewer.css'
import { useLive2DStore } from '../../stores/live2dStore'
import { patchModelUpdate } from '../../hooks/useLipSync'
import { setExpression } from '../../hooks/useExpression'

const MODEL_PATH = '/live2d/epsilon_free/runtime/Epsilon_free.model3.json'

/** 上腕ラインを画面下端に合わせるバストアップ */
const LAYOUT = {
  anchorX: 0.5,
  /** 大きいほど下寄りの基準点（上腕ライン付近: 0.72〜0.80） */
  anchorY: 0.76,
  /** 大きいほどキャラ全体が大きくなる */
  scalePerHeight: 1 / 1180 * 1.3,
  /** 大きいほどキャラ全体が下にずれる（px） */
  positionYOffset: 500,
}

Live2DModel.registerTicker(PIXI.Ticker)

function layoutModel(model: Live2DModel, width: number, height: number) {
  const scale = height * LAYOUT.scalePerHeight
  model.anchor.set(LAYOUT.anchorX, LAYOUT.anchorY)
  model.position.set(width / 2, height + LAYOUT.positionYOffset)
  model.scale.set(scale)
}

export function Live2DViewer() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current) return

    let app: Application | null = null
    let model: Live2DModel | null = null
    let destroyed = false
    let resizeObserver: ResizeObserver | null = null

    const resizeStage = () => {
      if (!app || !containerRef.current) return

      const width = containerRef.current.clientWidth
      const height = containerRef.current.clientHeight
      if (width <= 0 || height <= 0) return

      app.renderer.resize(width, height)
      if (model) {
        layoutModel(model, width, height)
      }
    }

    const init = async () => {
      try {
        const container = containerRef.current
        if (!container) return

        const width = container.clientWidth || 720
        const height = container.clientHeight || 780

        app = new Application({
          width,
          height,
          backgroundAlpha: 0,
          antialias: true,
          autoDensity: true,
          resolution: window.devicePixelRatio || 1,
          sharedTicker: true,
        })

        if (destroyed || !containerRef.current) return

        containerRef.current.appendChild(app.view as HTMLCanvasElement)

        model = await Live2DModel.from(MODEL_PATH)
        if (destroyed || !app || !model) return

        layoutModel(model, width, height)

        app.stage.addChild(model)
        useLive2DStore.getState().setModel(model)
        patchModelUpdate(model)
        model.interactive = false
        model.autoUpdate = true
        await setExpression('neutral')

        resizeObserver = new ResizeObserver(() => {
          resizeStage()
        })
        resizeObserver.observe(container)
      } catch (error) {
        console.error('Live2D init failed:', error)
      }
    }

    void init()

    return () => {
      destroyed = true
      resizeObserver?.disconnect()
      useLive2DStore.getState().clearModel()
      app?.destroy(true, { children: true })
    }
  }, [])

  return (
    <div className="live2d-stage">
      <div ref={containerRef} className="live2d-canvas" />
    </div>
  )
}
