import { useCallback, useEffect, useRef } from 'react'
import { useApp } from '../app-context.ts'
import { SceneCanvas } from '../ui/SceneCanvas.tsx'
import { GateIcon, GiantIcon, MapIcon, MuteIcon, SoundIcon } from '../ui/Icons.tsx'
import { keyArtScene, type Look } from '../art/scenes.ts'
import type { Ctx } from '../art/prims.ts'

/** Drop a painted poster at public/art/keyart-cover.png (then rebuild) to replace the drawn one. */
function useCover() {
  const img = useRef<HTMLImageElement | null>(null)
  useEffect(() => {
    if (!__HAS_KEYART__) return
    const i = new Image()
    i.onload = () => { img.current = i }
    i.src = './art/keyart-cover.png'
  }, [])
  return img
}

export function EntryGate({ onEnter, onIntro }: { onEnter: () => void; onIntro: () => void }) {
  const { t, lang, sound, toggleLang, toggleSound } = useApp()
  const cover = useCover()
  const draw = useCallback((x: Ctx, w: number, h: number, time: number, look: Look) => {
    const art = cover.current
    if (!art) return keyArtScene(x, w, h, time, look)
    const s = Math.max(w / art.width, h / art.height) * 1.04
    x.drawImage(art, (w - art.width * s) / 2 - look.px * 6, (h - art.height * s) / 2 - look.py * 3,
      art.width * s, art.height * s)
  }, [cover])

  return (
    <div className="screen gate">
      <SceneCanvas draw={draw} className="fill" label={t('appTitle')} />
      <div className="gate-top">
        <button className="round-btn" onClick={toggleSound} aria-pressed={sound}
          aria-label={`${t('sound')}: ${t(sound ? 'soundOn' : 'soundOff')}`}>
          {sound ? <SoundIcon /> : <MuteIcon />}
        </button>
        <button className="round-btn lang" onClick={toggleLang} aria-label={t('language')}>
          {lang.toUpperCase()}
        </button>
      </div>
      <header className="ribbon">
        <h1>{t('gameName')}</h1>
        <span>{t('subName')}</span>
      </header>
      <div className="gate-bottom">
        <p className="tagline">{t('tagline').split(' · ').map((line) => <span key={line}>{line}</span>)}</p>
        <ul className="features">
          <li><GateIcon /><span>{t('featGates')}</span></li>
          <li><GiantIcon /><span>{t('featGiants')}</span></li>
          <li><MapIcon /><span>{t('featAreas')}</span></li>
        </ul>
        <button className="cta" onClick={onEnter}>{t('enter')}</button>
        <button className="link" onClick={onIntro}>{t('watchIntro')}</button>
        <small className="version">v{__APP_VERSION__}</small>
      </div>
    </div>
  )
}
