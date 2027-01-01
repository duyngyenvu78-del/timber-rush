/** Victory and defeat: a walnut board, a lacquer ribbon and a felt tray. Purely a view; BattleScreen owns the rules. */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useApp } from '../app-context.ts'
import { click } from '../audio.ts'
import { coinSound } from '../audio/sound.ts'
import { CHEST_SLOTS, chestFor, type ChestTier } from '../game/meta.ts'
import type { CannonKind } from '../game/types.ts'
import {
  BoltArt, BrokenShieldArt, CannonArt, CardDeckArt, ChestArt, ClockArt, GearArt, HomeArt, PadlockArt, PlayIcon,
  RetryIcon, SoldierArt, SpringArt, SprigArt, StarArt, VideoArt, WaveShieldArt, WindSealArt,
} from '../ui/Icons.tsx'

/** A defeat with this little health left is called out. */
const NEAR_TAG_PCT = 25
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Rolls towards `target`, ticking like coins on the way up. */
function useCountUp(target: number) {
  const [value, setValue] = useState(() => (calm() ? target : 0))
  const from = useRef(value)
  useEffect(() => {
    const start = from.current
    if (start === target) return
    const began = performance.now()
    const length = calm() ? 0 : 750
    let frame = 0, ticks = 0
    const roll = (now: number) => {
      const k = length ? Math.min(1, Math.max(0, now - began) / length) : 1
      from.current = Math.round(start + (target - start) * (1 - (1 - k) ** 3))
      setValue(from.current)
      if (Math.floor(k * 8) > ticks) coinSound((ticks = Math.floor(k * 8)) * 3)
      if (k < 1) frame = requestAnimationFrame(roll)
    }
    frame = requestAnimationFrame(roll)
    return () => cancelAnimationFrame(frame)
  }, [target])
  return value
}

/** Shavings, coins and paper bursting from behind the crest. */
const Confetti = () => (
  <span className="res-confetti" aria-hidden="true">
    {Array.from({ length: 22 }, (_, i) => {
      const angle = (i / 22) * Math.PI * 2 + (i % 3) * 0.21
      const far = 6 + (i % 5) * 1.3
      return (
        <i key={i} className={['chip', 'coin', 'paper'][i % 3]} style={{
          '--x': `${(Math.cos(angle) * far).toFixed(2)}rem`, '--y': `${(Math.sin(angle) * far * 0.75).toFixed(2)}rem`,
          '--turn': `${(i % 2 ? 1 : -1) * (180 + i * 23)}deg`, animationDelay: `${(i % 4) * 40}ms`,
        } as React.CSSProperties} />
      )
    })}
  </span>
)

const Tile = ({ className = '', icon, value, label, children }: {
  className?: string; icon: ReactNode; value?: ReactNode; label: string; children?: ReactNode
}) => (
  <li className={`res-tile ${className}`}>
    <span className="res-pic">{icon}</span>
    {value !== undefined && <b>{value}</b>}
    <span className="res-name">{label}</span>
    {children}
  </li>
)

/** Without a label the value is a name, which gets a wider chip to itself. */
const Stat = ({ icon, value, label, title }: { icon: ReactNode; value: string; label?: string; title?: string }) => (
  <li className={label ? '' : 'wide'} title={title}>{icon}<span><b>{value}</b>{label && <small>{label}</small>}</span></li>
)

export interface ResultProps {
  won: boolean; level: number; last: boolean; fortPct: number
  gears: number; bonus: number; tripled: boolean
  stars: number; survivors: number; time: number; cannon: CannonKind
  /** null on a win means every chest slot was taken. */
  chest: ChestTier | null
  /** Spring Pieces owned, when this win brought a new one; otherwise 0. */
  springs: number
  /** Wind Seals owned, when this win brought a new one; otherwise 0. */
  seals: number
  noAds: boolean; canTriple: boolean; canRevive: boolean
  onTriple: () => void; onRevive: () => void; onNext: () => void; onRetry: () => void; onUpgrade: () => void; onLobby: () => void
}

export function ResultModal(p: ResultProps) {
  const { t } = useApp()
  const gears = useCountUp(p.tripled ? p.gears * 3 : p.gears)
  const title = t(p.won ? 'winTitle' : 'loseTitle')
  const tap = (fn: () => void) => () => { click(); fn() }
  const tier = p.chest ?? chestFor(p.level)
  const price = p.noAds ? <BoltArt /> : <VideoArt />
  const home = <button className="bevel brick" onClick={tap(p.onLobby)}><HomeArt /><span>{t('toLobby')}</span></button>
  const retry = <button className="bevel sage" onClick={tap(p.onRetry)}><RetryIcon size={20} /><span>{t('retry')}</span></button>

  return (
    <div className={`veil res-veil ${p.won ? 'won' : 'lost'}`}>
      <div className="res-panel" role="dialog" aria-modal="true" aria-label={title}>
        {p.won && <span className="res-burst" aria-hidden="true" />}
        <div className="res-board">
          <i className="res-rivet a" /><i className="res-rivet b" /><i className="res-rivet c" /><i className="res-rivet d" />
          <div className="res-crest">
            {p.won ? (
              <span className="res-stars" role="img" aria-label={`★ ${p.stars}/3`}>
                <i className="res-sprig left"><SprigArt /></i>
                {[0, 1, 2].map((i) => <span key={i} className={i < p.stars ? 'on' : ''}><StarArt /></span>)}
                <i className="res-sprig right"><SprigArt /></i>
              </span>
            ) : <span className="res-emblem"><BrokenShieldArt /></span>}
            {p.won && <Confetti />}
          </div>
          <h2 className="res-ribbon"><span>{title}</span></h2>
          <p className="res-level">{t('levelShort', p.level)}</p>

          <div className="res-paper">
            {p.won ? (
              <>
                <ul className="res-tray">
                  <Tile className={`gears ${p.tripled ? 'boost' : ''}`} icon={<GearArt />} value={`+${gears}`} label={t('gears')}>
                    {p.bonus > 0 && <small><span>{p.gears - p.bonus}</span><span>{t('lootTime')} +{p.bonus}</span></small>}
                  </Tile>
                  <Tile className={`chest ${tier} ${p.chest ? '' : 'full'}`} label={t(`chest_${tier}`)}
                    icon={<><ChestArt tier={tier} />{!p.chest && <span className="res-lock"><PadlockArt /></span>}</>}>
                    <em>{p.chest ? t('chestAddedToSlot') : t('chestTrayFull', `${CHEST_SLOTS}/${CHEST_SLOTS}`)}</em>
                  </Tile>
                  {p.springs > 0 && (
                    <Tile className="spring" icon={<SpringArt />} value="+1" label={t('springPiece')}>
                      <small>{p.springs}/5</small>
                    </Tile>
                  )}
                  {p.seals > 0 && (
                    <Tile className="spring seal" icon={<WindSealArt />} value="+1" label={t('windSeal')}>
                      <small>{p.seals}/5</small>
                    </Tile>
                  )}
                </ul>
                <ul className="res-stats">
                  <Stat icon={<SoldierArt />} value={String(p.survivors)} label={t('statsSurvivors')} />
                  <Stat icon={<ClockArt />} value={`${Math.floor(p.time / 60)}:${String(p.time % 60).padStart(2, '0')}`} label={t('statsTime')} />
                  <Stat icon={<CannonArt />} value={t(`card_${p.cannon}`)} title={t('statsCannon')} />
                </ul>
              </>
            ) : (
              <>
                <div className="res-fort">
                  {p.fortPct <= NEAR_TAG_PCT && <strong className="res-near">{t('nearMissTag')}</strong>}
                  <p><span>{t('enemyFort')}</span><b>{p.fortPct}%</b></p>
                  <span className="res-trough" role="meter" aria-label={t('enemyFort')} aria-valuenow={p.fortPct} aria-valuemin={0} aria-valuemax={100}>
                    <i style={{ width: `${Math.max(3, p.fortPct)}%` }} />
                  </span>
                </div>
                <p className="res-tip"><CardDeckArt /><span>{t('loseTip')}</span></p>
              </>
            )}
          </div>

          {p.won && p.canTriple && (
            <button className="bevel honey bonus x3" aria-label={`${t('x3Gears')}: +${p.gears * 3}`} onClick={tap(p.onTriple)}>
              {price}
              <span className="res-offer"><GearArt />+{p.gears}<PlayIcon size="0.8em" /><strong>+{p.gears * 3}</strong></span>
              <em>×3</em>
            </button>
          )}
          {p.won && p.tripled && <p className="res-claimed" role="status">✓ {t('claimedX3')}</p>}
          {!p.won && p.canRevive && (
            <button className="bevel honey bonus revive" onClick={tap(p.onRevive)}>
              <WaveShieldArt />
              <span><strong>{t('revive')}</strong><small>{t('reviveNote')}</small></span>
              {price}
            </button>
          )}

          {p.won && !p.last ? (
            <>
              <button className="bevel amber res-main" onClick={tap(p.onNext)}><span>{t('next')}</span><PlayIcon size={24} /></button>
              <div className="res-pair">{retry}{home}</div>
            </>
          ) : (
            <>
              <button className="bevel amber res-main" onClick={tap(p.onRetry)}><RetryIcon size={24} /><span>{t('retry')}</span></button>
              {p.won ? home : (
                <div className="res-pair">
                  <button className="bevel sage" onClick={tap(p.onUpgrade)}><CardDeckArt /><span>{t('upgradeCards')}</span></button>
                  {home}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
