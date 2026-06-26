import { useEffect, useRef } from "react";
import * as PIXI from 'pixi.js'
import { Application } from "pixi.js";
import { Live2DModel  } from "pixi-live2d-display/cubism4";
import './Live2DViewer.css'
import { useLive2DStore } from '../../stores/live2dStore'
import { patchModelUpdate } from '../../hooks/useLipSync'
import { setExpression } from '../../hooks/useExpression'

const MODEL_PATH = '/live2d/epsilon_free/runtime/Epsilon_free.model3.json';

Live2DModel.registerTicker(PIXI.Ticker);

export function Live2DViewer() {
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!containerRef.current) return;

        let app: Application | null = null;
        let destroyed = false;

        const init = async () => {
            try {
                app = new Application({
                    width: 720,
                    height: 900,
                    backgroundAlpha: 0,
                    antialias: true,
                    autoDensity: true,
                    resolution: window.devicePixelRatio || 1,
                    sharedTicker: true,
                });
    
                if (destroyed || !containerRef.current) return;
    
                containerRef.current.appendChild(app.view as HTMLCanvasElement)
    
                const model = await Live2DModel.from(MODEL_PATH)
                if (destroyed || !app) return;
    
                model.anchor.set(0.5, 0.58);
                model.position.set(360, 500);
                model.scale.set(0.44);
    
                app.stage.addChild(model);
                useLive2DStore.getState().setModel(model)
                patchModelUpdate(model)
                model.autoUpdate = true
                await setExpression('neutral')
            } catch (error) {
                console.error('Live2D init failed:', error)
            }
        }

        void init();

        return () => {
            destroyed = true
            useLive2DStore.getState().clearModel()
            app?.destroy(true, { children: true })
        }
    }, []);

    return (
        <div className="live2d-stage">
            <div ref={containerRef} className="live2d-canvas" />
        </div>
    )
}