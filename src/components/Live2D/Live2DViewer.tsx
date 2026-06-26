import { useEffect, useRef } from 'react'
import * as PIXI from 'pixi.js'
import { Application } from 'pixi.js'
import { Live2DModel } from 'pixi-live2d-display/cubism4'
import './Live2DViewer.css'
import { useLive2DStore } from '../../stores/live2dStore'
import { patchModelUpdate } from '../../hooks/useLipSync'
import { setExpression } from '../../hooks/useExpression'

const MODEL_PATH = '/live2d/epsilon_free/runtime/Epsilon_free.model3.json'

type LayoutConfig = {
  anchorX: number
  anchorY: number
  scalePerHeight: number
  /** model.position.y = height * positionYRatio */
  positionYRatio: number
}

const LAYOUT_DESKTOP: LayoutConfig = {
  anchorX: 0.5,
  anchorY: 0.76,
  scalePerHeight: (1 / 1180) * 1.3,
  positionYRatio: 1.55,
}

function isMobileLayout(width: number, height: number): boolean {
  return (
    width <= 768 ||
    (width <= 1024 && height > width)
  )
}

function getRendererResolution(): number {
  return Math.min(window.devicePixelRatio || 1, 2)
}

async function waitForContainerSize(
  container: HTMLElement,
): Promise<{ width: number; height: number }> {
  for (let i = 0; i < 60; i++) {
    const width = container.clientWidth
    const height = container.clientHeight
    if (width > 0 && height > 0) {
      return { width, height }
    }
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve())
    })
  }

  const vw = window.visualViewport?.width ?? window.innerWidth
  const vh = window.visualViewport?.height ?? window.innerHeight
  return { width: vw, height: vh }
}

Live2DModel.registerTicker(PIXI.Ticker)

function layoutModel(model: Live2DModel, width: number, height: number) {
  if (isMobileLayout(width, height)) {
    // 顔〜上半身がチャット上の領域（画面上半分）に収まるよう上部配置
    const upperH = height * 0.52
    const scale = Math.min(width / 620, upperH / 760) * 0.94
    model.anchor.set(0.5, 0.14)
    model.position.set(width / 2, upperH * 0.5)
    model.scale.set(scale)
    return
  }

  const layout = LAYOUT_DESKTOP
  const scale = height * layout.scalePerHeight
  model.anchor.set(layout.anchorX, layout.anchorY)
  model.position.set(width / 2, height * layout.positionYRatio)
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

    let viewportCleanup: (() => void) | undefined

    const init = async () => {
      try {
        const container = containerRef.current
        if (!container) return

        const { width, height } = await waitForContainerSize(container)

        if (destroyed || !containerRef.current) return

        app = new Application({
          width,
          height,
          backgroundAlpha: 0,
          antialias: true,
          autoDensity: true,
          resolution: getRendererResolution(),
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

        const onViewportChange = () => {
          if (isMobileLayout(window.innerWidth, window.innerHeight)) return
          resizeStage()
        }
        window.visualViewport?.addEventListener('resize', onViewportChange)
        window.visualViewport?.addEventListener('scroll', onViewportChange)
        viewportCleanup = () => {
          window.visualViewport?.removeEventListener('resize', onViewportChange)
          window.visualViewport?.removeEventListener('scroll', onViewportChange)
        }
      } catch (error) {
        console.error('Live2D init failed:', error)
      }
    }

    void init()

    return () => {
      destroyed = true
      resizeObserver?.disconnect()
      viewportCleanup?.()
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
