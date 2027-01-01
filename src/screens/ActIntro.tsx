/** The two-frame cutscene that opens a new act, with a way out on every frame. */
import { useState } from 'react'
import { useApp } from '../app-context.ts'
import { click } from '../audio.ts'
import { actGarden, actOverlord } from '../art/scenes.ts'
import { SceneCanvas } from '../ui/SceneCanvas.tsx'
import { SkipIcon } from '../ui/Icons.tsx'

const FRAMES = [actGarden, actOverlord]

export function ActIntro({ onDone }: { onDone: () => void }) {
  const { t, story } = useApp()
  const [i, setI] = useState(0)
  const next = () => (i === FRAMES.length - 1 ? onDone() : setI(i + 1))
  return (
    <div className="screen intro act-intro" role="dialog" aria-modal="true" aria-label={story.act2.title} onClick={() => { click(); next() }}>
      <div className="intro-frame" key={i}>
        <SceneCanvas draw={FRAMES[i]} className="fill" />
      </div>
      <h2 className="act-title"><span>{story.act2.title}</span></h2>
      <button className="skip" onClick={(e) => { e.stopPropagation(); click(); onDone() }}>
        {t('skip')} <SkipIcon size={18} />
      </button>
      <div className="caption">
        <p aria-live="polite">{story.act2.frames[i]}</p>
        <div className="dots">{FRAMES.map((_, n) => <i key={n} className={n === i ? 'on' : ''} />)}</div>
        <button className="link">{t(i === FRAMES.length - 1 ? 'tapStart' : 'tapNext')}</button>
      </div>
    </div>
  )
}
