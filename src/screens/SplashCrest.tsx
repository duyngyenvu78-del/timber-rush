/** Splash key crest: a real gear train, two crossed nut cannons, an oak shield and the golden chestnut. */
import type { CSSProperties } from 'react'

const MODULE = 5
const rad = (deg: number) => (deg * Math.PI) / 180
const at = (r: number, a: number) => `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`

/** A toothed outline centred on 0,0 with one tooth pointing along +x. */
function gearPath(teeth: number) {
  const pitch = (MODULE * teeth) / 2
  const outer = pitch + MODULE * 0.9
  const root = pitch - MODULE * 1.1
  const step = (Math.PI * 2) / teeth
  let d = ''
  for (let i = 0; i < teeth; i++) {
    const a = i * step
    d += `${i ? 'L' : 'M'}${at(root, a - step * 0.33)}L${at(outer, a - step * 0.15)}L${at(outer, a + step * 0.15)}L${at(root, a + step * 0.33)}`
    d += `A${root} ${root} 0 0 1 ${at(root, a + step * 0.67)}`
  }
  return `${d}Z`
}

interface Gear { x: number; y: number; teeth: number; phase: number; turn: 1 | -1 }

/** Places `teeth` against `from` in direction `deg`, phased so a tooth always meets a gap. */
function mesh(from: Gear, teeth: number, deg: number): Gear {
  const dist = (MODULE * (from.teeth + teeth)) / 2
  const fromStep = 360 / from.teeth
  const step = 360 / teeth
  const s = ((((deg - from.phase) / fromStep) % 1) + 1) % 1
  return {
    x: from.x + Math.cos(rad(deg)) * dist,
    y: from.y + Math.sin(rad(deg)) * dist,
    teeth,
    phase: deg + 180 - step * (0.5 - s),
    turn: from.turn === 1 ? -1 : 1,
  }
}

const BIG: Gear = { x: 102, y: 216, teeth: 20, phase: 6, turn: 1 }
const MID = mesh(BIG, 14, 6)
const SMALL = mesh(MID, 12, -34)
/** Seconds per turn for a 20-tooth gear; the others follow their tooth count. */
const PERIOD = 18

function GearWheel({ x, y, teeth, phase, turn }: Gear) {
  const root = (MODULE * teeth) / 2 - MODULE * 1.1
  const spin: CSSProperties = { animationDuration: `${(PERIOD * teeth) / 20}s`, animationDirection: turn === 1 ? 'normal' : 'reverse' }
  const spokes = teeth > 15 ? 5 : 4
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
      <circle cx="4" cy="6" r={root + 4} fill="#0d1a12" opacity=".4" />
      <g className="spin" style={spin}>
        <path d={gearPath(teeth)} transform={`rotate(${phase.toFixed(2)})`} fill="#c8913a" stroke="#5f3b12" strokeWidth="1.6" strokeLinejoin="round" />
      </g>
      {/* Lighting stays put while the metal turns under it. */}
      <circle r={root - 1.5} fill="url(#brass-disc)" stroke="#fff0b8" strokeOpacity=".55" strokeWidth="1.2" />
      <circle r={root * 0.74} fill="#8a5a1e" stroke="#4f300d" strokeWidth="1.2" />
      <circle r={root * 0.7} fill="url(#brass-well)" />
      <g className="spin" style={spin}>
        {Array.from({ length: spokes }, (_, i) => (
          <g key={i} transform={`rotate(${(360 / spokes) * i})`}>
            <path d={`M0 -4.5L${root * 0.72} -3L${root * 0.72} 3L0 4.5Z`} fill="#d9a44a" stroke="#6b4314" strokeWidth=".8" />
            <circle cx={root * 0.85} r="2.3" fill="#ffe7a3" stroke="#6b4314" strokeWidth=".9" />
          </g>
        ))}
      </g>
      <circle r={root * 0.24} fill="url(#brass-disc)" stroke="#5f3b12" strokeWidth="1.4" />
      <circle r={root * 0.09} fill="#5f3b12" />
    </g>
  )
}

/** One barrel drawn along +x from the crossing point; the other side is its mirror image. */
function Cannon() {
  return (
    <g>
      <path d="M-18 -19 L128 -14 L128 14 L-18 19 Q-30 0 -18 -19Z" fill="url(#bronze)" stroke="#4a2408" strokeWidth="2.5" />
      <circle cx="-31" r="8" fill="url(#bronze)" stroke="#4a2408" strokeWidth="2" />
      {[14, 78].map((x) => (
        <g key={x}>
          <rect x={x} y="-20" width="12" height="40" rx="4" fill="url(#brass-band)" stroke="#5f3b12" strokeWidth="1.6" />
          <circle cx={x + 6} cy="-11" r="2" fill="#fff3c4" />
          <circle cx={x + 6} cy="10" r="2" fill="#7a4d14" />
        </g>
      ))}
      <path d="M122 -17 Q136 -23 147 -22 L147 22 Q136 23 122 17Z" fill="url(#brass-band)" stroke="#5f3b12" strokeWidth="2" />
      <ellipse cx="147" rx="7" ry="22" fill="#e9b758" stroke="#5f3b12" strokeWidth="2" />
      <ellipse cx="148" rx="4" ry="14" fill="#2a1406" />
      <path d="M-10 -12 L118 -9" stroke="#fff2cf" strokeWidth="3.5" strokeLinecap="round" opacity=".6" />
    </g>
  )
}

const NUT = 'M0 -50 C3 -39 11 -35 22 -31 C40 -23 52 -6 49 13 C46 33 28 42 0 42 C-28 42 -46 33 -49 13 C-52 -6 -40 -23 -22 -31 C-11 -35 -3 -39 0 -50Z'
const STAR = 'M0 -10 Q1.6 -1.6 10 0 Q1.6 1.6 0 10 Q-1.6 1.6 -10 0 Q-1.6 -1.6 0 -10Z'

export function SplashCrest() {
  return (
    <svg className="crest" viewBox="0 14 300 260" aria-hidden="true">
      <defs>
        <linearGradient id="bronze" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f0b060" /><stop offset=".25" stopColor="#ffd9a0" />
          <stop offset=".55" stopColor="#b86a2a" /><stop offset="1" stopColor="#5c2c0c" />
        </linearGradient>
        <linearGradient id="brass-band" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffeaa0" /><stop offset=".45" stopColor="#e0a840" /><stop offset="1" stopColor="#7d4f14" />
        </linearGradient>
        <radialGradient id="brass-disc" cx=".32" cy=".28" r=".85">
          <stop offset="0" stopColor="#fff0b4" /><stop offset=".45" stopColor="#d9a23f" /><stop offset="1" stopColor="#7a4c14" />
        </radialGradient>
        <radialGradient id="brass-well" cx=".68" cy=".72" r=".8">
          <stop offset="0" stopColor="#8d5c1f" /><stop offset="1" stopColor="#4a2d0c" />
        </radialGradient>
        <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff3b8" /><stop offset=".3" stopColor="#e8b347" />
          <stop offset=".62" stopColor="#a66d1f" /><stop offset=".82" stopColor="#e0a845" /><stop offset="1" stopColor="#6e430f" />
        </linearGradient>
        <radialGradient id="oak" cx=".4" cy=".32" r=".75">
          <stop offset="0" stopColor="#9a5f30" /><stop offset=".6" stopColor="#5e3417" /><stop offset="1" stopColor="#2f1708" />
        </radialGradient>
        <radialGradient id="gold-nut" cx=".34" cy=".3" r=".8">
          <stop offset="0" stopColor="#fff3c0" /><stop offset=".22" stopColor="#ffc648" />
          <stop offset=".6" stopColor="#d9780f" /><stop offset="1" stopColor="#7e3306" />
        </radialGradient>
        <linearGradient id="cap" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f26a55" /><stop offset="1" stopColor="#a82a20" />
        </linearGradient>
        <radialGradient id="halo">
          <stop offset=".5" stopColor="#ffd479" stopOpacity=".75" /><stop offset="1" stopColor="#ffd479" stopOpacity="0" />
        </radialGradient>
      </defs>

      <GearWheel {...BIG} />
      <GearWheel {...MID} />
      <GearWheel {...SMALL} />

      <g transform="translate(150 148) rotate(-38)"><Cannon /></g>
      <g transform="translate(150 148) scale(-1 1) rotate(-38)"><Cannon /></g>

      {/* Shield */}
      <g transform="translate(150 136)">
        <circle r="96" fill="url(#halo)" />
        <circle cx="4" cy="8" r="79" fill="#140a03" opacity=".45" />
        <circle r="78" fill="url(#rim)" stroke="#4f2f0a" strokeWidth="2.5" />
        <circle r="65" fill="url(#oak)" stroke="#4f2f0a" strokeWidth="3" />
        <path d="M-61 -22Q0 -32 61 -22M-64 14Q0 6 64 14M-52 40Q0 33 52 40M-44 -48Q0 -56 44 -48" fill="none" stroke="#2a1406" strokeWidth="1.6" opacity=".55" />
        <circle r="60" fill="none" stroke="#e8b347" strokeWidth="1.4" opacity=".7" />
        {Array.from({ length: 8 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 45 + 22.5}) translate(71.5 0)`}>
            <circle r="4" fill="url(#brass-disc)" stroke="#5f3b12" strokeWidth="1" />
            <circle cx="-1" cy="-1" r="1.2" fill="#fff8d8" />
          </g>
        ))}

        {/* Golden chestnut with a carpenter's cap */}
        <g transform="translate(0 7)">
          <path d={NUT} transform="translate(3 5)" fill="#1c0b02" opacity=".5" />
          <path d={NUT} fill="url(#gold-nut)" stroke="#a9571a" strokeWidth="4" strokeLinejoin="round" />
          <path d="M-46 25Q-36 18-27 23Q-18 17-9 22Q0 16 9 22Q18 17 27 23Q36 18 46 25C38 38 22 42 0 42C-22 42-38 38-46 25Z" fill="#ffe6ad" stroke="#a9571a" strokeWidth="2" strokeLinejoin="round" />
          <path d="M-22 31v4M-7 29v5M8 30v5M23 31v4" stroke="#c98a3c" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M2 -40C14 -30 26 -22 33 -8M-2 -40C-8 -34-12 -30-17 -27" fill="none" stroke="#8c3d08" strokeWidth="2" strokeLinecap="round" opacity=".55" />
          <path d="M-31 -2C-31 -16-22 -26-12 -30" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".8" />
          <circle cx="-31" cy="9" r="2.6" fill="#fff" opacity=".8" />
          <g fill="#3a1b06">
            <ellipse cx="-13" cy="1" rx="5.2" ry="7" /><ellipse cx="13" cy="1" rx="5.2" ry="7" />
          </g>
          <g fill="#fff"><circle cx="-11.4" cy="-1.8" r="2" /><circle cx="14.6" cy="-1.8" r="2" /></g>
          <g fill="#f0702c" opacity=".55"><ellipse cx="-25" cy="12" rx="6.5" ry="4" /><ellipse cx="25" cy="12" rx="6.5" ry="4" /></g>
          <path d="M-8 11Q0 20 8 11" fill="none" stroke="#3a1b06" strokeWidth="3" strokeLinecap="round" />
          <g transform="translate(-17 -29) rotate(-24) scale(.7)">
            <path d="M-28 4C-28 -18-14 -27 0 -27C14 -27 28 -18 28 4Z" fill="url(#cap)" stroke="#6e170f" strokeWidth="2.5" />
            <path d="M-34 3Q0 -7 34 3Q36 10 28 11Q0 3-28 11Q-36 10-34 3Z" fill="url(#brass-band)" stroke="#5f3b12" strokeWidth="2" />
            <path d="M-19 -9C-17 -17-10 -21-3 -22" fill="none" stroke="#ffd0c4" strokeWidth="3.5" strokeLinecap="round" opacity=".8" />
            <path d={gearPath(8)} transform="translate(4 -12) scale(.34)" fill="#ffd45a" stroke="#6b4314" strokeWidth="4" />
            <circle cx="4" cy="-12" r="2.4" fill="#8a5a1e" />
          </g>
        </g>
      </g>

      {[[82, 82, 1, 0], [224, 106, 0.75, 0.8], [203, 196, 0.9, 1.5], [96, 190, 0.6, 2.1], [150, 56, 0.7, 1.1]].map(([x, y, s, delay]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`}>
          <path className="twinkle" d={STAR} fill="#fffbe6" style={{ animationDelay: `${delay}s` }} />
        </g>
      ))}
    </svg>
  )
}
