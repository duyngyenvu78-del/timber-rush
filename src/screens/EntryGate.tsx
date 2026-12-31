import { useCallback, useEffect, useRef, useState } from 'react'
import { useApp } from '../app-context.ts'
import { SceneCanvas } from '../ui/SceneCanvas.tsx'
import { ArenaIcon, GateIcon, GiantIcon, MapIcon, MuteIcon, SoundIcon } from '../ui/Icons.tsx'
import { keyArtScene, type Look } from '../art/scenes.ts'
import type { Ctx } from '../art/prims.ts'
import { DemoBattle } from '../ui/DemoBattle.tsx'
import { loadSave, patchSave } from '../storage.ts'
import { LangModal } from '../ui/LangModal.tsx'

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
  const { t, lang, sound, toggleSound } = useApp()
  const [picking, setPicking] = useState(false)
  const cover = useCover()
  const [demo, setDemo] = useState(() => loadSave().demo && !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const draw = useCallback((x: Ctx, w: number, h: number, time: number, look: Look) => {
    const art = cover.current
    if (!art) return keyArtScene(x, w, h, time, look)
    const s = Math.max(w / art.width, h / art.height) * 1.04
    x.drawImage(art, (w - art.width * s) / 2 - look.px * 6, (h - art.height * s) / 2 - look.py * 3,
      art.width * s, art.height * s)
  }, [cover])

  return (
    <div className="screen gate">
      {demo ? <DemoBattle /> : <SceneCanvas draw={draw} className="fill" label={t('appTitle')} />}
      <div className="gate-top">
        <button className={`round-btn ${demo ? '' : 'off'}`} aria-pressed={demo} aria-label={t('demo')} title={t('demo')}
          onClick={() => { patchSave({ demo: !demo }); setDemo(!demo) }}>
          <ArenaIcon size="1.5em" />
        </button>
        <button className="round-btn" onClick={toggleSound} aria-pressed={sound}
          aria-label={`${t('sound')}: ${t(sound ? 'soundOn' : 'soundOff')}`}>
          {sound ? <SoundIcon /> : <MuteIcon />}
        </button>
        <button className="round-btn lang" onClick={() => setPicking(true)} aria-label={t('language')}>
          {lang.slice(-2).toUpperCase()}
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
      {picking && <LangModal onClose={() => setPicking(false)} />}
    </div>
  )
}
