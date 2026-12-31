/** A chest opening: it rattles, the lid bursts in gold light, then the rewards turn over one by one. */
import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useApp } from '../../app-context.ts'
import { SceneCanvas } from '../../ui/SceneCanvas.tsx'
import { AmberIcon, GearIcon, SkipIcon } from '../../ui/Icons.tsx'
import { playEvents } from '../../audio/sound.ts'
import type { ChestTier, Loot } from '../../game/meta.ts'
import type { GameEvent } from '../../game/types.ts'
import { click } from '../../audio.ts'
import { CARD_ART, CHEST_ART, CHEST_OPEN_ART } from './art.ts'

const SHAKE_MS = 900, BURST_MS = 450
const sound = (type: GameEvent['type']) => playEvents([{ type } as GameEvent])

export function ChestOpenModal({ tier, loot, title, onClose }: { tier: ChestTier; loot: Loot; title?: string; onClose: () => void }) {
  const { t } = useApp()
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const [stage, setStage] = useState<'shake' | 'burst' | 'cards'>(calm ? 'cards' : 'shake')
  const [instant, setInstant] = useState(calm)
  useEffect(() => {
    if (stage === 'cards') return
    sound(stage === 'shake' ? 'fort' : 'crack')
    const id = setTimeout(() => setStage(stage === 'shake' ? 'burst' : 'cards'), stage === 'shake' ? SHAKE_MS : BURST_MS)
    return () => clearTimeout(id)
  }, [stage])

  const tiles: [string, ReactNode, string, string][] = [
    ...(loot.gears ? [['gears', <GearIcon size="2.4rem" />, t('gears'), `+${loot.gears}`] as [string, ReactNode, string, string]] : []),
    ...(loot.amber ? [['amber', <AmberIcon size="2.4rem" />, t('amber'), `+${loot.amber}`] as [string, ReactNode, string, string]] : []),
    ...(loot.shards ?? []).map(([id, n]): [string, ReactNode, string, string] =>
      [id, <SceneCanvas draw={CARD_ART[id]} />, t(`card_${id}`), `+${n}`]),
  ]
  return createPortal(
    <div className="veil chest-veil">
      <div className="modal chest-open" role="dialog" aria-modal="true" aria-label={title ?? t(`chest_${tier}`)} data-stage={stage}>
        <header>
          <h2>{title ?? t(`chest_${tier}`)}</h2>
          {stage !== 'cards' && (
            <button className="mini skip-open" onClick={() => { click(); setInstant(true); setStage('cards') }}><SkipIcon size="1em" />{t('skip')}</button>
          )}
        </header>
        <div className={`chest-stage ${stage}`}>
          <span className="rays" aria-hidden="true" />
          <SceneCanvas draw={stage === 'shake' ? CHEST_ART[tier] : CHEST_OPEN_ART[tier]} />
        </div>
        {stage === 'cards' && (
          <>
            <ul className={`flips ${instant ? 'instant' : ''}`}>
              {tiles.map(([key, art, label, n], i) => (
                <li key={key} className={key} style={{ animationDelay: `${i * 0.18}s` }}>
                  <span className="pic">{art}</span><small>{label}</small><b>{n}</b>
                </li>
              ))}
            </ul>
            <button className="cta" onClick={() => { click(); onClose() }}>{t('ok')}</button>
          </>
        )}
      </div>
    </div>,
    document.getElementById('root')!,
  )
}
