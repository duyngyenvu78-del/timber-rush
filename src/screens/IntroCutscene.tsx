import { useCallback, useEffect, useState } from 'react'
import { useApp } from '../app-context.ts'
import { SceneCanvas } from '../ui/SceneCanvas.tsx'
import { SkipIcon } from '../ui/Icons.tsx'
import { introAttack, introIgnite, introPeace } from '../art/scenes.ts'
import { STORY } from '../data/story.ts'
import { click } from '../audio.ts'

const FRAMES = [introPeace, introAttack, introIgnite]
const AUTO_MS = 5000

export function IntroCutscene({ onDone }: { onDone: () => void }) {
  const { t, lang } = useApp()
  const [i, setI] = useState(0)
  const last = i === FRAMES.length - 1
  const next = useCallback(() => (last ? onDone() : setI((n) => n + 1)), [last, onDone])

  // The last frame waits for the player.
  useEffect(() => {
    if (last) return
    const id = setTimeout(next, AUTO_MS)
    return () => clearTimeout(id)
  }, [i, last, next])

  return (
    <div className="screen intro" onClick={() => { click(); next() }}>
      <div className="intro-frame" key={i}>
        <SceneCanvas draw={FRAMES[i]} className="fill" />
      </div>
      <button className="skip" onClick={(e) => { e.stopPropagation(); onDone() }}>
        {t('skip')} <SkipIcon size={18} />
      </button>
      <div className="caption">
        <p aria-live="polite">{STORY[lang].intro[i]}</p>
        <div className="dots">{FRAMES.map((_, n) => <i key={n} className={n === i ? 'on' : ''} />)}</div>
        <button className="link">{t(last ? 'tapStart' : 'tapNext')}</button>
      </div>
    </div>
  )
}
