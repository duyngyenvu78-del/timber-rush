import { useEffect } from 'react'
import { useApp } from '../app-context.ts'
import { SceneCanvas } from '../ui/SceneCanvas.tsx'
import { gear, planks, glow, type Ctx } from '../art/prims.ts'
import { chestnut } from '../art/characters.ts'

export const SPLASH_MS = 1300

function backdrop(x: Ctx, w: number, h: number) {
  planks(x, 0, 0, w, h, '#c99862', h / 11, 61, true)
  glow(x, w / 2, h * 0.42, w * 0.8, '255,233,180', 0.85)
}
function badge(x: Ctx, w: number, h: number, t: number) {
  const s = Math.min(w, h)
  gear(x, w / 2, h / 2, s * 0.47, t * 0.9, '#d9a441', 14)
  gear(x, w / 2, h / 2, s * 0.32, -t * 1.3, '#fff0d0', 24)
  chestnut(x, w / 2, h / 2 + s * 0.015, s * 0.2)
}

export function SplashScreen({ onDone }: { onDone: () => void }) {
  const { t } = useApp()
  useEffect(() => {
    const id = setTimeout(onDone, SPLASH_MS)
    return () => clearTimeout(id)
  }, [onDone])
  return (
    <div className="screen splash">
      <SceneCanvas draw={backdrop} className="fill" />
      <div className="splash-center">
        <div className="badge"><SceneCanvas draw={badge} /></div>
        <h1>{t('gameName')}</h1>
        <p>{t('subName')}</p>
        <div className="loader" role="progressbar" aria-label={t('loading')}>
          <i style={{ animationDuration: `${SPLASH_MS}ms` }} />
        </div>
        <small>{t('loading')}</small>
      </div>
    </div>
  )
}
