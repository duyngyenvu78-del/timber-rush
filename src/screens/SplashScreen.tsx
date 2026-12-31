import { useEffect, useState, type CSSProperties } from 'react'
import { useApp } from '../app-context.ts'
import { SplashCrest } from './SplashCrest.tsx'
import './splash.css'

export const SPLASH_MS = 1650
/** The longest the splash waits past its own time for the language. */
const WAIT_MS = 1000
const TIPS = ['tipCharge', 'tipFire', 'tipTurtle'] as const
const TIP_MS = 3200

/** Sawdust and golden motes: solid dots and four-point stars only, spread by fixed pseudo-random steps. */
const MOTES = Array.from({ length: 26 }, (_, i) => {
  const r = (n: number) => ((i + 1) * n) % 1
  return {
    star: i % 4 === 0,
    style: {
      left: `${r(0.618) * 100}%`,
      top: `${8 + r(0.414) * 92}%`,
      '--size': `${1 + r(0.732) * 2}`,
      animationDuration: `${6 + r(0.303) * 7}s`,
      animationDelay: `-${r(0.577) * 12}s`,
    } as CSSProperties,
  }
})

/** Curved lacquer ribbon carrying the game name; the lettering follows the same arc. */
function Ribbon({ title }: { title: string }) {
  // Rough advance widths in em, so long names shrink to stay on the ribbon.
  const ems = [...title].reduce((w, c) => w + (c === ' ' ? 0.28 : c > '\u2e80' ? 1 : 0.66), 0)
  const size = Math.min(40, Math.floor(312 / ems))
  const text = (className: string, dy: number) => (
    <text className={className} fontSize={size} dy={dy + size * 0.36} textAnchor="middle" aria-hidden="true">
      <textPath href="#title-arc" startOffset="50%">{title}</textPath>
    </text>
  )
  return (
    <h1 className="splash-ribbon" aria-label={title}>
      <svg viewBox="0 0 400 116" aria-hidden="true">
        <defs>
          <linearGradient id="lacquer" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ec6250" /><stop offset=".5" stopColor="#c8382c" /><stop offset="1" stopColor="#8d1f19" />
          </linearGradient>
          <linearGradient id="copper" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffe7a6" /><stop offset=".5" stopColor="#d49540" /><stop offset="1" stopColor="#85501a" />
          </linearGradient>
          <linearGradient id="cream" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fffdf2" /><stop offset=".5" stopColor="#fff0c4" /><stop offset="1" stopColor="#ffcf6a" />
          </linearGradient>
          <path id="title-arc" d="M20 70 Q200 38 380 70" />
        </defs>
        {/* Forked tails tucked behind the band */}
        <g fill="#8d231c" stroke="url(#copper)" strokeWidth="3" strokeLinejoin="round">
          <path d="M46 58 L4 66 L18 84 L6 103 L58 96Z" />
          <path d="M354 58 L396 66 L382 84 L394 103 L342 96Z" />
        </g>
        <path d="M24 47 Q200 9 376 47 L376 96 Q200 62 24 96Z" transform="translate(0 6)" fill="#1b0b04" opacity=".4" />
        <path d="M24 42 Q200 4 376 42 L376 93 Q200 59 24 93Z" fill="url(#lacquer)" stroke="url(#copper)" strokeWidth="5" strokeLinejoin="round" />
        <path d="M33 49 Q200 14 367 49 M33 85 Q200 52 367 85" fill="none" stroke="#ffd58a" strokeWidth="1.4" opacity=".6" />
        {text('title-depth', 5)}
        {text('title-depth', 3)}
        {text('title-face', 0)}
      </svg>
    </h1>
  )
}

function WindKey() {
  return (
    <svg viewBox="-20 -20 40 40" aria-hidden="true">
      <g className="wind-spin">
        <path d="M-3 -3C-6 -18-19 -16-18 -6C-19 0-10 2-3 3ZM3 3C6 18 19 16 18 6C19 0 10 -2 3 -3Z" fill="#ffd45a" stroke="#7a4a0c" strokeWidth="2" strokeLinejoin="round" />
        <path d="M-14 -10Q-10 -13-7 -9M14 10Q10 13 7 9" fill="none" stroke="#fff6cc" strokeWidth="2" strokeLinecap="round" />
        <circle r="6" fill="#e8a92c" stroke="#7a4a0c" strokeWidth="2" />
        <circle cx="-1.5" cy="-1.5" r="2" fill="#fff3bd" />
      </g>
    </svg>
  )
}

/** `hold` keeps the splash up (?splash=1) until it is tapped, looping the bar and the tips. */
export function SplashScreen({ onDone, hold = false, ready }: {
  onDone: () => void; hold?: boolean; ready?: Promise<unknown>
}) {
  const { t } = useApp()
  const [tip, setTip] = useState(() => Math.floor(Math.random() * TIPS.length))

  useEffect(() => {
    if (hold) {
      const id = setInterval(() => setTip((n) => (n + 1) % TIPS.length), TIP_MS)
      return () => clearInterval(id)
    }
    let gone = false
    let cap: ReturnType<typeof setTimeout> | undefined
    const id = setTimeout(() => {
      void Promise.race([ready, new Promise((done) => { cap = setTimeout(done, WAIT_MS) })])
        .then(() => { if (!gone) onDone() })
    }, SPLASH_MS)
    return () => {
      gone = true
      clearTimeout(id)
      clearTimeout(cap)
    }
  }, [onDone, hold, ready])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault()
        onDone()
      }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [onDone])

  const run: CSSProperties = hold
    ? { animationDuration: '3.6s', animationIterationCount: 'infinite' }
    : { animationDuration: `${SPLASH_MS - 100}ms` }

  return (
    <div className="screen splash" onClick={onDone}>
      <div className="splash-motes" aria-hidden="true">
        {MOTES.map((m, i) => <i key={i} className={m.star ? 'star' : ''} style={m.style} />)}
      </div>

      <div className="splash-workshop" aria-hidden="true">
        <svg className="big-gear" viewBox="-50 -50 100 100">
          <path d={Array.from({ length: 16 }, (_, i) => {
            const p = (r: number, k: number) => {
              const a = ((i + k) / 16) * Math.PI * 2
              return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`
            }
            return `${i ? 'L' : 'M'}${p(40, 0)}L${p(49, 0.14)}L${p(49, 0.46)}L${p(40, 0.6)}`
          }).join('') + 'ZM28 0A28 28 0 1 0 -28 0A28 28 0 1 0 28 0Z'} fillRule="evenodd" />
          <path d="M-29 -4H29V4H-29ZM-4 -29H4V29H-4Z" />
          <circle r="10" />
        </svg>
        <svg className="roofs" viewBox="0 0 400 90" preserveAspectRatio="none">
          <path className="far" d="M0 90V52L34 28L68 52V40H82V20H94V44L132 16L176 48V36L214 60V46L262 18L300 44V24H314V50L352 30L400 58V90Z" />
          <path className="near" d="M0 90V68L44 46L92 70V62L138 74L170 66H232L270 52L316 72L356 48L400 70V90Z" />
          <path className="lit" d="M38 66h9v10h-9zM128 80h9v10h-9zM352 66h9v10h-9z" />
        </svg>
      </div>

      {['top', 'bottom'].map((corner) => (
        <svg key={corner} className={`oak-sprig ${corner}`} viewBox="0 0 120 120" aria-hidden="true">
          <path d="M0 0Q40 34 92 74" fill="none" stroke="#5b3a1e" strokeWidth="4" strokeLinecap="round" />
          {[[30, 22, -18, 1], [38, 34, 96, 0.9], [64, 50, 4, 1], [62, 58, 86, 0.85], [88, 72, 36, 0.95]].map(([x, y, turn, size]) => (
            <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
              <path d="M0 0C6 -3 6 -11 13 -9C15 -17 24 -15 25 -10C33 -14 38 -8 34 -3C42 0 38 7 31 6C33 13 24 15 21 10C18 17 9 13 11 8C5 11 0 6 0 0Z" fill="#4c7a45" stroke="#22422a" strokeWidth="1.5" />
              <path d="M2 0L31 0" stroke="#9ac17a" strokeWidth="1.2" fill="none" />
            </g>
          ))}
        </svg>
      ))}
      <div className="splash-vignette" aria-hidden="true" />

      <div className="splash-hero">
        <div className="crest-stage">
          <div className="sunburst" aria-hidden="true" />
          <div className="amber-glow" aria-hidden="true" />
          <SplashCrest />
        </div>
        <Ribbon title={t('gameName')} />
        <p className="splash-plaque"><i /><span>{t('subName')}</span><i /></p>
      </div>

      <div className="splash-loading">
        <div className="windup" role="progressbar" aria-label={t('loading')}>
          <div className="windup-track">
            <div className="windup-fill" style={run} />
          </div>
          <b className="cap-end left" /><b className="cap-end right" />
          <div className="windup-rail">
            <div className="windup-key" style={run}><WindKey /></div>
          </div>
        </div>
        <p className="splash-status">{t('loading')}</p>
        <p className="splash-tip" key={tip}>{t(TIPS[tip])}</p>
      </div>
    </div>
  )
}
