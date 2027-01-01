import { useId, type ReactNode } from 'react'

/** One stroke style for the whole UI: 24 grid, 2px round line, soft fill. */
const icon = (body: ReactNode) =>
  function Icon({ size = 24 }: { size?: number | string }) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {body}
      </svg>
    )
  }
const soft = { fill: 'currentColor', fillOpacity: 0.22 }

export const ShopIcon = icon(<><path {...soft} d="M3 9l1.8-5h14.4L21 9a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z" /><path d="M5 12v8h14v-8M10 20v-5h4v5" /></>)
export const CardsIcon = icon(<><rect x="3" y="6" width="11" height="15" rx="2" transform="rotate(-8 8.5 13.5)" /><rect {...soft} x="10" y="3" width="11" height="15" rx="2" transform="rotate(8 15.5 10.5)" /><path d="M15.5 7.5l1 2.5 2 .5-2 1.5-.5 2.5-1.5-2-2.5-.2 2-1.6z" /></>)
export const ArenaIcon = icon(<><path {...soft} d="M4 13l11-7 3.5 5-10 6z" /><circle cx="8" cy="17" r="4" /><circle cx="8" cy="17" r="1" /><circle cx="19.5" cy="5.5" r="2.2" /></>)
export const WorkshopIcon = icon(<><path {...soft} d="M13 4l7 7-3 3-7-7z" /><path d="M13.5 10.5L4 20M10 7l2-4 3 1" /></>)
export const BookIcon = icon(<><path {...soft} d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1z" /><path d="M12 6v14" /></>)
export const GearIcon = icon(<><path {...soft} d="M10.3 2h3.4l.5 2.6 1.6.700 2.2-1.500 2.400 2.400-1.500 2.200.700 1.600 2.600.500v3.400l-2.600.500-.700 1.600 1.500 2.200-2.400 2.400-2.200-1.500-1.600.700-.500 2.600h-3.400l-.500-2.600-1.600-.700-2.200 1.500-2.400-2.400 1.500-2.200-.700-1.600-2.600-.500v-3.400l2.600-.500.700-1.600L3.600 6.200 6 3.800l2.200 1.500 1.600-.700z" /><circle cx="12" cy="12" r="3.200" /></>)
export const AmberIcon = icon(<><path {...soft} d="M12 2l7 6-2 10-5 4-5-4L5 8z" /><path d="M5 8l7 3 7-3M12 11v11" /></>)
export const BoxIcon = icon(<><path {...soft} d="M3 11h18v9H3z" /><path d="M4 11l2-4h12l2 4M10 15h4" /><path d="M11 6V2l4 1" /><circle cx="9.500" cy="6" r="1.500" /></>)
export const SoundIcon = icon(<><path {...soft} d="M4 9h4l5-4v14l-5-4H4z" /><path d="M16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11" /></>)
export const MuteIcon = icon(<><path {...soft} d="M4 9h4l5-4v14l-5-4H4z" /><path d="M16.500 9.500l5 5M21.500 9.500l-5 5" /></>)
export const GateIcon = icon(<><path d="M4 21V9a8 8 0 0 1 16 0v12" /><path {...soft} d="M8 21V10a4 4 0 0 1 8 0v11" /><path d="M10 15h4M12 13v4" /></>)
export const GiantIcon = icon(<><ellipse {...soft} cx="12" cy="14" rx="6" ry="7" /><path d="M12 8v13M9 8C5 7 5 3 7 2M15 8c4-1 4-5 2-6M6 12l-4-2M6 17l-4 2M18 12l4-2M18 17l4 2" /></>)
export const MapIcon = icon(<><path {...soft} d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" /><path d="M9 4v14M15 6v14" /></>)
export const ChestIcon = icon(<><path {...soft} d="M3 11V9a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v2z" /><path d="M3 11v9h18v-9M10 11v3h4v-3" /></>)
export const AdIcon = icon(<><rect {...soft} x="2.5" y="5" width="19" height="14" rx="3" /><path fill="currentColor" d="M10 9l6 3-6 3z" /></>)
export const ClockIcon = icon(<><circle {...soft} cx="12" cy="12" r="9" /><path d="M12 7v5l3.500 2" /></>)
export const StarIcon = icon(<path fill="currentColor" d="M12 3l2.600 5.600 6 .700-4.500 4.100 1.200 6L12 16.400 6.700 19.400l1.200-6L3.400 9.300l6-.700z" />)
/** The chestnut, both sides of the battle button. */
export const NutIcon = () => (
  <svg className="nut" viewBox="0 0 24 24" aria-hidden="true" stroke="#4a2208" strokeWidth="1.8" strokeLinejoin="round">
    <path fill="#a9561f" d="M12 3c6 3 10 6 9.500 11-.500 4.500-4.500 7-9.500 7s-9-2.500-9.500-7C2 9 6 6 12 3z" />
    <path fill="#f0cd94" d="M3.800 17c2-2.500 4.800-3.500 8.200-3.500s6.200 1 8.200 3.500c-1.700 2.600-4.700 4-8.200 4s-6.500-1.400-8.200-4z" />
    <path fill="none" stroke="#fff" strokeLinecap="round" d="M7 10c1-1.500 2.500-2.600 3.800-3.400" />
  </svg>
)
export const BoltIcon = icon(<path fill="currentColor" d="M13 2L5 14h6l-1 8 9-12h-6z" />)
export const CloseIcon = icon(<path d="M6 6l12 12M18 6L6 18" />)
export const SkipIcon = icon(<path d="M5 5l8 7-8 7zM17 5v14" />)
export const LockIcon = icon(<><rect {...soft} x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>)
export const CalendarIcon = icon(<><rect {...soft} x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4M9 13h6l-3 6" /></>)
export const QuestIcon = icon(<><rect {...soft} x="5" y="4" width="14" height="17" rx="2" /><path d="M9 3h6v3H9zM8.5 11l1.5 1.5 3-3M8.5 17l1.5 1.5 3-3" /></>)
export const PlayIcon = icon(<path fill="currentColor" d="M8 5l11 7-11 7z" />)
export const RetryIcon = icon(<path strokeWidth="2.8" d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5M18.5 2.5v4.8h-4.8" />)
export const ShakeIcon = icon(<><rect {...soft} x="8" y="4" width="8" height="16" rx="2" /><path d="M4.5 8v8M2 10.5v3M19.5 8v8M22 10.5v3" /></>)
export const BackIcon = icon(<path strokeWidth="3" d="M19 12H6M11 5.500L4.500 12l6.500 6.500" />)

/* ---------- shop illustrations: layered toy pieces, dark wood outline, light from the top left ---------- */

const WOOD = ['#f0c283', '#a9662f'], BRASS = ['#ffe9a0', '#c98a22'], RED = ['#f4766a', '#a92a22'],
  GEM = ['#ffd06a', '#d9610f'], SAGE = ['#a9c9a2', '#4f7350'], PAPER = ['#fffaf0', '#e8cf9e'],
  SILVER = ['#f4f7fb', '#8d99ad'], COPPER = ['#ffc7a0', '#a4552a'],
  STEEL = ['#cdd6e4', '#56657e']
type Paint = (colors: string[]) => string

/** 64 grid. `body` asks for a gradient by its colours. */
function Art({ body }: { body: (paint: Paint) => ReactNode }) {
  const id = useId().replace(/\W/g, '')
  const all = [WOOD, BRASS, RED, GEM, SAGE, PAPER, STEEL]
  return (
    <svg className="art" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        {all.map(([top, bottom], i) => (
          <linearGradient key={i} id={`${id}${i}`} x1="0" y1="0" x2=".35" y2="1">
            <stop offset="0" stopColor={top} /><stop offset="1" stopColor={bottom} />
          </linearGradient>
        ))}
      </defs>
      <ellipse cx="32" cy="58" rx="24" ry="4.500" fill="#3d2413" opacity=".25" />
      <g stroke="#5a3419" strokeWidth="2.400" strokeLinejoin="round" strokeLinecap="round">{body((c) => `url(#${id}${all.indexOf(c)})`)}</g>
    </svg>
  )
}
const shine = (d: string) => <path d={d} fill="none" stroke="#fff" strokeWidth="2.200" opacity=".7" />
const gem = (paint: Paint, x: number, y: number, s: number) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} strokeWidth={2.4 / s}>
    <path fill={paint(GEM)} d="M0-15L12-6 8 10 0 15-8 10-12-6z" />
    <path fill="#fff" stroke="none" opacity=".45" d="M0-15L-12-6-4-2z" />
    <path fill="none" opacity=".55" d="M-12-6L-4-2 4-2 12-6M-4-2L0 15 4-2 0-15z" />
  </g>
)

/** A little oak wardrobe with a brass hanger on its doors. */
export const WardrobeArt = () => <Art body={(p) => <>
  <path fill={p(WOOD)} d="M12 16h40v38H12z" />
  <path fill={p(RED)} d="M9 17c2-7 12-11 23-11s21 4 23 11z" />
  <path fill="none" d="M32 18v36M16 54v5M48 54v5" />
  <path fill="none" stroke="#5a3419" strokeWidth="6" d="M32 29v-2c4-1 4-6 0-6-2 0-3 1-3 3M32 29L19 39h26z" />
  <path fill="none" stroke="#ffd35a" strokeWidth="3" d="M32 29v-2c4-1 4-6 0-6-2 0-3 1-3 3M32 29L19 39h26z" />
  <circle cx="27" cy="46" r="2.600" fill={p(BRASS)} /><circle cx="37" cy="46" r="2.600" fill={p(BRASS)} />
  {shine('M15 20v24')}
</>} />

export const AmberArt = ({ pile = false }: { pile?: boolean }) => <Art body={(p) => pile
  ? <>{gem(p, 18, 38, 1.05)}{gem(p, 46, 39, 1)}{gem(p, 32, 31, 1.65)}<path fill="none" stroke="#fff" d="M52 12v8M48 16h8M11 16v6M8 19h6" /></>
  : <>{gem(p, 32, 32, 1.65)}<path fill="none" stroke="#fff" d="M51 11v8M47 15h8" /></>} />

/* The three toy chests: contact shadow, planked body with a thick dark rim, raised metal and a top-left highlight. */
const CHEST = {
  wood: { wood: ['#ffd899', '#d99a4e', '#a5632a'], metal: ['#ffe7a6', '#e0a843', '#9a6418'], grain: '#8a4f1f' },
  bronze: { wood: ['#9a6a45', '#6b4128', '#452616'], metal: ['#ffc7a0', '#d2723e', '#8a3c1c'], grain: '#2c160a' },
  royal: { wood: ['#d0414a', '#8f1a2a', '#560a18'], metal: ['#fff3b0', '#ffc93c', '#b8780c'], grain: '#3d0510' },
} as const
const LID = 'M7 31V24C7 15 14 10 22 10h20c8 0 15 5 15 14v7z'
const rivets = (at: [number, number][]) => at.map(([x, y]) => (
  <g key={`${x} ${y}`} stroke="none"><circle cx={x} cy={y} r="1.7" fill="#5a3419" /><circle cx={x - .4} cy={y - .5} r=".8" fill="#fff6d0" /></g>
))

export function ChestArt({ tier }: { tier: keyof typeof CHEST }) {
  const id = useId().replace(/\W/g, '')
  const look = CHEST[tier]
  const wood = `url(#${id}w)`, metal = `url(#${id}m)`
  return (
    <svg className="art chest-svg" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        {([['w', look.wood], ['m', look.metal]] as const).map(([key, [top, mid, bottom]]) => (
          <linearGradient key={key} id={`${id}${key}`} x1="0" y1="0" x2=".3" y2="1">
            <stop offset="0" stopColor={top} /><stop offset=".5" stopColor={mid} /><stop offset="1" stopColor={bottom} />
          </linearGradient>
        ))}
        <radialGradient id={`${id}s`}><stop offset=".3" stopColor="#140a02" stopOpacity=".6" /><stop offset="1" stopColor="#140a02" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="32" cy="57" rx="31" ry="6" fill={`url(#${id}s)`} />
      <g stroke="#3b1f0c" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
        <rect x="9" y="30" width="46" height="26" rx="5" fill={wood} />
        <path d={LID} fill={wood} />
        <path d="M12 20h40M11 42h42M11 49h42" fill="none" stroke={look.grain} strokeWidth="1.3" opacity=".65" />
        <path d="M16 45.500q5-1.500 9 0M40 52.500q4 1 8 0M20 15.500q6-1.500 11 0" fill="none" stroke={look.grain} strokeWidth="1" opacity=".55" />
        {tier === 'wood' && <>
          {/* two brass straps, leaning in over lid and body */}
          <path d="M17 11h7l-5 45h-7zM40 11h7l5 45h-7z" fill={metal} strokeWidth="1.8" />
          {rivets([[20, 15], [17.500, 37], [15.800, 51], [44, 15], [46.500, 37], [48.200, 51]])}
          <rect x="7" y="28" width="50" height="6" rx="3" fill={metal} />
          <circle cx="32" cy="34" r="7.500" fill={metal} />
          <circle cx="32" cy="34" r="4" fill="#f08a1d" strokeWidth="1.4" />
          <circle cx="30.800" cy="32.600" r="1.300" fill="#fff" stroke="none" />
        </>}
        {tier === 'bronze' && <>
          <path d="M9 45v6q0 5 5 5h7v-4.500h-7.500V45zM55 45v6q0 5-5 5h-7v-4.500h7.500V45z" fill={metal} strokeWidth="1.6" />
          <path d="M7 31V24C7 15 14 10 22 10h20c8 0 15 5 15 14v7h-5v-7c0-6-4-9.500-10-9.500H22c-6 0-10 3.500-10 9.500v7z" fill={metal} />
          <rect x="7" y="28" width="50" height="7" rx="3" fill={metal} />
          {/* old verdigris in the creases */}
          <path d="M10 33.500h9M45 33.500h9M10 26q0-5 3-8M54 26q0-5-3-8M12 53.500h7M45 53.500h7" fill="none" stroke="#4fbfa8" strokeWidth="1.8" opacity=".9" />
          {rivets([[13, 31.500], [21, 31.500], [43, 31.500], [51, 31.500], [32, 12.500]])}
          <path d="M22 26q10 3 20 0v11q-2 8-10 11-8-3-10-11z" fill={metal} />
          <path d="M25.500 30q6.500 1.800 13 0v7q-1.500 4.500-6.500 6.500-5-2-6.500-6.500z" fill="#3f9d8a" strokeWidth="1.3" />
          <path d="M32 33.500a2.400 2.400 0 0 1 1.100 4.500l.6 3h-3.400l.6-3a2.400 2.400 0 0 1 1.100-4.500z" fill="#2c160a" stroke="none" />
        </>}
        {tier === 'royal' && <>
          <path d="M7 31V24C7 15 14 10 22 10h20c8 0 15 5 15 14v7h-4.500v-7c0-6-4-9.500-10.500-9.500H22c-6.500 0-10.500 3.500-10.500 9.500v7z" fill={metal} />
          <path d="M9 34v17q0 5 5 5h36q5 0 5-5V34h-4.500v17.500h-37V34z" fill={metal} />
          <rect x="7" y="28" width="50" height="7" rx="3" fill={metal} />
          {rivets([[11.500, 31.500], [20, 31.500], [44, 31.500], [52.500, 31.500]])}
          <path d="M22 46l-2-17 7 6 5-9 5 9 7-6-2 17z" fill={metal} />
          <path d="M32 36l3.500 4.500L32 45l-3.500-4.500z" fill="#5fd4ff" strokeWidth="1.3" />
          <path d="M32 7.500l6 7-6 7.500-6-7.500z" fill="#ff5d6c" strokeWidth="1.6" />
          <path d="M31 10.500l-2.500 3.500h3z" fill="#fff" stroke="none" />
        </>}
        <path d="M11.500 24.500c.5-6.500 4.500-9.500 10-10M12.500 39v6" fill="none" stroke="#fff" strokeWidth="2" opacity=".75" />
      </g>
    </svg>
  )
}

export const ShardArt = ({ slot }: { slot: 'cannon' | 'soldier' | 'champ' }) => <Art body={(p) => <>
  <path fill={p(SAGE)} transform="rotate(-12 30 32)" d="M14 9h30v46H14z" />
  <path fill={p(PAPER)} d="M20 8h30l-4 14 6 6-5 8 3 20H20z" />
  {slot === 'cannon' && <><path fill={p(RED)} d="M24 34l17-12 6 8-15 11z" /><circle fill={p(WOOD)} cx="30" cy="42" r="8" /><circle fill={p(BRASS)} cx="30" cy="42" r="2.500" /></>}
  {slot === 'soldier' && <><path fill={p(WOOD)} d="M27 34h14l3 16H24z" /><circle fill={p(WOOD)} cx="34" cy="27" r="8" /><path fill={p(RED)} d="M25 25c1-11 17-11 18 0z" /></>}
  {slot === 'champ' && <><ellipse fill={p(SAGE)} cx="34" cy="38" rx="11" ry="13" /><path fill="none" d="M34 25v26M28 27c-6-2-7-8-4-12M40 27c6-2 7-8 4-12" /></>}
  {shine('M24 13h12')}
</>} />

export const GiftArt = () => <Art body={(p) => <>
  <rect fill={p(WOOD)} x="12" y="30" width="40" height="26" rx="4" />
  <rect fill={p(WOOD)} x="8" y="21" width="48" height="12" rx="4" />
  <path fill={p(RED)} d="M27 21h10v35H27z" />
  <path fill={p(RED)} d="M32 21c-18 3-19-18-6-13 4 2 6 8 6 13zm0 0c18 3 19-18 6-13-4 2-6 8-6 13z" />
  {shine('M13 26h9M17 37v12')}
</>} />

/** The starter bundle: a gift box with amber and the fire cone spilling out. */
export const BundleArt = () => <Art body={(p) => <>
  <path fill={p(RED)} d="M38 6c10 6 14 14 10 22-3 5-13 5-16 0-3-6 1-9 3-13 2 3 3 4 4 4 1-4 1-8-1-13z" />
  <path fill={p(BRASS)} d="M39 18c4 3 6 7 4 10s-7 3-8 0 2-5 4-10z" />
  {gem(p, 18, 24, .95)}
  <rect fill={p(WOOD)} x="9" y="35" width="46" height="21" rx="4" />
  <rect fill={p(WOOD)} x="6" y="28" width="52" height="11" rx="4" />
  <path fill={p(BRASS)} d="M27 28h10v28H27z" />
  <circle fill={p(RED)} cx="32" cy="40" r="6" />
  {shine('M11 32h10M14 42v9')}
</>} />

export const VipArt = () => <Art body={(p) => <>
  <circle fill={p(BRASS)} cx="32" cy="31" r="26" />
  <circle fill={p(SAGE)} cx="32" cy="31" r="19" />
  <path fill={p(BRASS)} d="M36 11L20 34h10l-4 18 18-25H33z" />
  {shine('M12 24c3-8 9-12 15-14')}
</>} />

export const PassArt = () => <Art body={(p) => <>
  <path fill={p(BRASS)} d="M17 26l-3-19 10 9 8-12 8 12 10-9-3 19z" />
  <rect fill={p(WOOD)} x="8" y="30" width="48" height="26" rx="5" />
  <path fill={p(BRASS)} d="M6 26h52v9H6z" />
  <circle fill={p(RED)} cx="32" cy="45" r="7" />
  <path fill="none" stroke="#fff" strokeWidth="1.800" d="M31 48v-7l4 1" />
  <circle fill="#fff" stroke="none" cx="30" cy="48" r="2" />
  {shine('M13 39v11M11 30h10')}
</>} />

/** A drawstring sack with a gear stamped on it. */
export const GearBagArt = ({ big = false }: { big?: boolean }) => <Art body={(p) => <>
  {big && <circle fill={p(BRASS)} cx="50" cy="45" r="10" />}
  <path fill={p(WOOD)} d="M22 22c-12 9-15 19-13 26 2 8 11 9 23 9s21-1 23-9c2-7-1-17-13-26z" />
  <path fill={p(WOOD)} d="M24 21l-5-12 8 4 5-5 5 5 8-4-5 12z" />
  <path fill={p(RED)} d="M21 19h22v6H21z" />
  <path fill={p(BRASS)} d="M29 30h6l1 4 4-2 4 4-2 4 4 1v6l-4 1 2 4-4 4-4-2-1 4h-6l-1-4-4 2-4-4 2-4-4-1v-6l4-1-2-4 4-4 4 2z" transform="translate(32 42) scale(.82) translate(-32 -42)" />
  <circle fill={p(WOOD)} cx="32" cy="42" r="4" />
  {shine('M15 40c1-6 4-10 8-13')}
</>} />

/* ---------- privileges ---------- */

export const KeyIcon = ({ size = 24 }: { size?: number | string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="key-icon">
    <g stroke="#6b4208" strokeWidth="1.4" strokeLinejoin="round">
      <path fill="#ffcb3d" d="M13.5 10.500l8 8v3h-3.500v-2.500h-2.500v-2.500H13l-2.500-2.500z" />
      <circle fill="#ffd95a" cx="8" cy="8" r="6.300" />
      <circle fill="#8a5430" cx="7.200" cy="7.200" r="2.200" />
    </g>
    <path d="M3.800 7.500c.4-2 1.900-3.400 3.800-3.700" stroke="#fff6c8" strokeWidth="1.300" fill="none" strokeLinecap="round" />
  </svg>
)

export const KeyArt = () => <Art body={(p) => <>
  <path fill={p(BRASS)} d="M34 28l24 24v7H48v-7h-6v-7h-7l-7-7z" />
  <circle fill={p(BRASS)} cx="22" cy="22" r="18" />
  <circle fill={p(WOOD)} cx="21" cy="21" r="8" />
  <circle fill={p(RED)} cx="21" cy="21" r="3.500" />
  {shine('M10 22c1-7 5-11 11-12')}
</>} />

export const MonthlyArt = () => <Art body={(p) => <>
  <rect fill={p(WOOD)} x="5" y="14" width="54" height="40" rx="7" />
  <rect fill={p(SAGE)} x="10" y="19" width="44" height="30" rx="4" />
  <path fill={p(BRASS)} d="M19 40l-3-17 9 8 7-12 7 12 9-8-3 17z" />
  <path fill={p(BRASS)} d="M19 39h26v7H19z" />
  <circle fill={p(RED)} cx="32" cy="34" r="3.500" />
  {shine('M10 22c2-3 5-4 9-4')}
</>} />

export const BadgeArt = ({ level = 0 }: { level?: number }) => <Art body={(p) => <>
  <path fill={p(RED)} d="M18 36l-7 24 11-5 7 8 5-24zM46 36l7 24-11-5-7 8-5-24z" />
  <circle fill={p(level >= 5 ? BRASS : level >= 3 ? SILVER : level >= 1 ? COPPER : WOOD)} cx="32" cy="28" r="23" />
  <circle fill={p(SAGE)} cx="32" cy="28" r="15" />
  <path fill={p(BRASS)} d="M32 16l3.600 7.600 8.200 1-6 5.700 1.600 8.200-7.400-4.100-7.400 4.100 1.600-8.200-6-5.700 8.200-1z" />
  {shine('M13 24c2-7 7-12 14-14')}
</>} />

export const TrophyArt = () => <Art body={(p) => <>
  <path fill={p(BRASS)} d="M17 10H6c0 12 5 18 14 19M47 10h11c0 12-5 18-14 19" />
  <path fill={p(BRASS)} d="M16 7h32v18c0 11-7 18-16 18S16 36 16 25z" />
  <path fill={p(BRASS)} d="M28 42h8v8h-8z" />
  <rect fill={p(WOOD)} x="18" y="49" width="28" height="10" rx="3" />
  <path fill={p(RED)} d="M32 15l3 6 6 1-4.500 4 1 6-5.500-3-5.500 3 1-6-4.500-4 6-1z" />
  {shine('M21 13v11')}
</>} />

/* ---------- battle results ---------- */

/** Eight blunt teeth round the origin. */
const COG = 'M-5-27H5L6.5-20 12-17.7 18-21.6 24-14 19-9 20.5-4 27-3V6L20.5 7 18 12.5 22 18.500 15 24.500 9.500 20 5 21.800 4 27H-5L-6.500 21.500-12 19-18 23-24.500 16-20 10.500-22 5-27 4V-5L-21-6.500-18.500-12-22.500-18-16-24.500-10-20-6-21.500z'

export const GearArt = () => <Art body={(p) => <g transform="translate(32 31)">
  <path fill={p(BRASS)} d={COG} />
  <circle fill={p(GEM)} r="12.500" />
  <circle fill={p(BRASS)} r="6" />
  {shine('M-17-7c2-6 7-10 12-11.500')}
</g>} />

/** A wind-up key off the Music Box: the Spring Piece. */
export const SpringArt = () => <Art body={(p) => <>
  <path fill={p(BRASS)} d="M28 30h8v26h-8zM36 43h9v6h-9zM36 51h7v5h-7z" />
  <path fill={p(BRASS)} fillRule="evenodd" d="M32 30C24 38 7 33 7 20S24 3 32 13c8-10 25-6 25 7S40 38 32 30zM15 20c0 6 6 8 10 4s0-11-4-11-6 3-6 7zm34 0c0-4-2-7-6-7s-8 7-4 11 10 2 10-4z" />
  <circle fill={p(RED)} cx="32" cy="22" r="6" />
  {shine('M12 17c1-4 4-7 8-7')}
</>} />

export const StarArt = () => <Art body={(p) => <>
  <path fill={p(BRASS)} d="M32 4l8.500 17.500L60 24 46 38l3.500 19L32 48l-17.500 9L18 38 4 24l19.500-2.500z" />
  <path fill={p(GEM)} stroke="none" opacity=".55" d="M32 17l4.500 9.500 10.500 1.500-7.500 7.500 2 10-9.500-5-9.500 5 2-10-7.500-7.500 10.500-1.500z" />
  {shine('M14 26l11-1.500L30 14')}
</>} />

/** Two oak leaves and an acorn, to cradle the victory stars. */
export const SprigArt = () => <Art body={(p) => <>
  <path fill="none" d="M58 52C46 50 36 44 30 34" />
  <path fill={p(SAGE)} d="M33 37C24 40 20 34 14 36c1-6-6-6-8-11 6-1 2-8 8-10 3 4 7-3 11 0 0 6 7 5 6 11 5 2 3 8 2 11z" />
  <path fill={p(SAGE)} d="M42 44c-2-7 3-9 2-15 5 1 5-5 10-6 1 5 7 3 8 8-4 2 0 8-4 11-3-2-4 4-8 3-3-1-5 1-8-1z" />
  <ellipse fill={p(GEM)} cx="34" cy="50" rx="6" ry="7" />
  <path fill={p(WOOD)} d="M27 47c0-8 14-8 14 0z" />
  <path d="M29 33L14 20M46 41l9-12" fill="none" strokeWidth="1.6" opacity=".6" />
</>} />

export const SoldierArt = () => <Art body={(p) => <>
  <path fill={p(WOOD)} d="M20 36h24l5 21H15z" />
  <path fill={p(RED)} d="M19 41h26v6H19z" />
  <circle fill={p(WOOD)} cx="32" cy="27" r="14" />
  <path fill={p(SAGE)} d="M16 24C17 2 47 2 48 24c-10-4-22-4-32 0z" />
  <path d="M26 30v2M38 30v2" fill="none" strokeWidth="3.500" />
  {shine('M21 17c2-4 5-6 9-7')}
</>} />

export const ClockArt = () => <Art body={(p) => <>
  <path fill={p(BRASS)} d="M26 3h12v8H26z" />
  <circle fill={p(BRASS)} cx="32" cy="34" r="24" />
  <circle fill={p(PAPER)} cx="32" cy="34" r="17" />
  <path d="M32 23v11l8 5" fill="none" strokeWidth="3.500" />
  {shine('M13 29c2-7 7-12 13-14')}
</>} />

export const CannonArt = () => <Art body={(p) => <>
  <path fill={p(STEEL)} d="M14 30L47 8l11 16-31 22z" />
  <path fill={p(BRASS)} d="M44 6l6-4 12 18-6 4z" />
  <circle fill={p(WOOD)} cx="23" cy="43" r="15" />
  <circle fill={p(BRASS)} cx="23" cy="43" r="5" />
  <path d="M23 29v8M23 49v8M9 43h8M29 43h8" fill="none" />
  {shine('M21 29l20-13')}
</>} />

/** An iron beetle's mark on a split shield. */
export const BrokenShieldArt = () => <Art body={(p) => <>
  <path fill={p(STEEL)} d="M32 3l25 8v19c0 15-11 24-25 30C18 54 7 45 7 30V11z" />
  <ellipse fill={p(RED)} cx="32" cy="32" rx="11" ry="13" />
  <path fill={p(RED)} d="M25 19c-5-3-5-7-3-10 2 4 5 5 7 6zm14 0c5-3 5-7 3-10-2 4-5 5-7 6z" />
  <path d="M21 28l-8-3M21 36l-8 3M43 28l8-3M43 36l8 3" fill="none" />
  <path d="M35 4l-7 17 8 8-8 12 5 18" fill="none" stroke="#1d2433" strokeWidth="3.500" />
  {shine('M13 15l12-4')}
</>} />

export const WaveShieldArt = () => <Art body={(p) => <>
  <path fill={p(SAGE)} d="M24 8l19 7v15c0 12-8 20-19 25C13 50 5 42 5 30V15z" />
  <path fill={p(BRASS)} d="M24 18l3.500 8 8.500 1-6.500 6 2 9-7.500-4.500L16.500 42l2-9-6.500-6 8.500-1z" />
  <path d="M48 16c7 8 7 22 0 30M55 9c11 13 11 31 0 44" fill="none" stroke="#fff6d8" strokeWidth="4" />
</>} />

export const VideoArt = () => <Art body={(p) => <>
  <rect fill={p(PAPER)} x="4" y="13" width="56" height="39" rx="9" />
  <path fill={p(RED)} d="M25 22l19 10.500L25 43z" />
  {shine('M10 22c1-3 3-4 6-4')}
</>} />

export const BoltArt = () => <Art body={(p) => <>
  <path fill={p(BRASS)} d="M38 3L11 36h15l-6 25 33-37H36z" />
  {shine('M20 31l14-18')}
</>} />

export const HomeArt = () => <Art body={(p) => <>
  <path fill={p(WOOD)} d="M11 29h42v27H11z" />
  <path fill={p(RED)} d="M4 30L32 5l28 25-5 5-23-20L9 35z" />
  <path fill={p(BRASS)} d="M25 56V42a7 7 0 0 1 14 0v14z" />
  {shine('M15 36v14')}
</>} />

export const CardDeckArt = () => <Art body={(p) => <>
  <rect fill={p(SAGE)} x="8" y="11" width="31" height="43" rx="5" transform="rotate(-10 23 32)" />
  <rect fill={p(PAPER)} x="24" y="9" width="31" height="44" rx="5" transform="rotate(8 40 31)" />
  <path fill={p(BRASS)} d="M41 18l4 9 9.500 1-7 6.500 2 9.500-8.500-5-8.500 5 2-9.500-7-6.500 9.500-1z" />
</>} />

export const PadlockArt = () => <Art body={(p) => <>
  <path fill="none" stroke="#5a3419" strokeWidth="11" d="M19 30V20a13 13 0 0 1 26 0v10" />
  <path fill="none" stroke="#cdd6e4" strokeWidth="6" d="M19 30V20a13 13 0 0 1 26 0v10" />
  <rect fill={p(RED)} x="10" y="28" width="44" height="30" rx="7" />
  <path fill={p(BRASS)} d="M32 35a5 5 0 0 1 2.500 9.300L36 52h-8l1.500-7.700A5 5 0 0 1 32 35z" />
  {shine('M16 37v12')}
</>} />

/* ---------- the giant on the battle button ---------- */

export function ChampIcon({ champ }: { champ: 'scarab' | 'turtle' | 'dragonfly' }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" stroke="#3d2413" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      {champ === 'scarab' ? (
        <>
          <path fill="none" d="M12 24l-7-3M12 31l-8 1M15 37l-6 7M36 24l7-3M36 31l8 1M33 37l6 7" />
          <path fill="#ffd45a" d="M21 15C16 12 14 8 15 3c3 4 5 5 7 6l2 4 2-4c2-1 4-2 7-6 1 5-1 9-6 12z" />
          <ellipse fill="#c97a1e" cx="24" cy="19" rx="10" ry="6" />
          <path fill="#f4a632" d="M12 27c0-5 5-7 12-7s12 2 12 7c0 10-5 17-12 17S12 37 12 27z" />
          <path fill="none" d="M24 21v22" />
          <path fill="none" stroke="#fff1b8" d="M17 28c0 4 1 7 3 9" />
        </>
      ) : champ === 'turtle' ? (
        <>
          <ellipse fill="#b5cf7e" cx="24" cy="9" rx="7" ry="7" />
          <path fill="#b5cf7e" d="M10 18l-6-3 2 9zM38 18l6-3-2 9zM11 36l-5 7 9-2zM37 36l5 7-9-2z" />
          <ellipse fill="#8a5c2e" cx="24" cy="28" rx="16" ry="15" />
          <path fill="#c99a62" d="M24 18l8 5v10l-8 5-8-5V23z" />
        </>
      ) : (
        <>
          <path fill="#bfeee8" d="M24 19C14 8 3 8 4 15s10 9 20 8zM24 19c10-11 21-11 20-4s-10 9-20 8zM24 25c-9-1-18 3-16 8s11 1 16-6zM24 25c9-1 18 3 16 8s-11 1-16-6z" />
          <rect fill="#2f9c93" x="20.500" y="17" width="7" height="27" rx="3.500" />
          <circle fill="#46c2b5" cx="24" cy="13" r="7" />
        </>
      )}
    </svg>
  )
}

/* ---------- the chapter map ---------- */

export const MapCompassArt = () => <Art body={(p) => <>
  <path fill={p(PAPER)} d="M5 14l16-6 22 6 16-6v42l-16 6-22-6-16 6z" />
  <path fill="none" opacity=".45" d="M21 8v42M43 14v42" />
  <circle fill={p(BRASS)} cx="34" cy="33" r="17" />
  <circle fill={p(PAPER)} cx="34" cy="33" r="11" />
  <path fill={p(RED)} stroke="none" d="M41 26l-4 10-6-6z" />
  <path fill={p(STEEL)} stroke="none" d="M27 40l4-10 6 6z" />
  <circle fill={p(BRASS)} cx="34" cy="33" r="2.500" />
  {shine('M21 30c1-5 4-9 9-10')}
</>} />

/** A boss level: the iron beetle under its crown. */
export const CrownBossArt = () => <Art body={(p) => <>
  <ellipse fill={p(STEEL)} cx="32" cy="42" rx="19" ry="15" />
  <path fill="none" d="M15 38l-9-4M15 48l-8 5M49 38l9-4M49 48l8 5M32 30v26" />
  <circle fill={p(RED)} cx="24" cy="41" r="4" /><circle fill={p(RED)} cx="40" cy="41" r="4" />
  <path fill={p(BRASS)} d="M15 29l-4-23 12 10 9-13 9 13 12-10-4 23z" />
  <circle fill={p(RED)} stroke="none" cx="32" cy="21" r="3.500" />
  {shine('M17 15l2 9')}
</>} />

export const MusicShardArt = SpringArt

export const MusicBoxArt = () => <Art body={(p) => <>
  <path fill={p(RED)} d="M10 27L16 9h32l6 18z" />
  <rect fill={p(WOOD)} x="8" y="27" width="48" height="29" rx="5" />
  <path fill={p(BRASS)} d="M6 26h52v8H6z" />
  <path fill={p(BRASS)} d="M27 50a5 4 0 1 0 8 0V38l9 2v5l-5-1v9a5 4 0 1 1-12-3z" />
  {shine('M18 13h14M14 40v10')}
</>} />

export const ScrollCheckArt = () => <Art body={(p) => <>
  <path fill={p(PAPER)} d="M15 10h34v44H15z" />
  <rect fill={p(WOOD)} x="9" y="5" width="46" height="9" rx="4.500" />
  <rect fill={p(WOOD)} x="9" y="50" width="46" height="9" rx="4.500" />
  <circle fill={p(SAGE)} cx="32" cy="32" r="14" />
  <path fill="none" stroke="#fff6d8" strokeWidth="5" d="M25 32l5 5 9-10" />
  {shine('M19 18h8')}
</>} />

/** Act 2's seal: a scalloped brass rim, a sage wax disc and a pinwheel catching the wind. */
export const WindSealArt = () => <Art body={(p) => <>
  <path fill={p(BRASS)} d="M32 3l8 5 9 0 4 8 8 5-2 9 3 9-7 6-2 9-9 2-7 6-8-4-9 1-4-8-8-5 1-9-4-8 6-6 2-10 10-1z" />
  <circle fill={p(SAGE)} cx="32" cy="32" r="19" />
  <path fill={p(PAPER)} d="M32 32V15l13 8zM32 32h17l-8 13zM32 32v17l-13-8zM32 32H15l8-13z" />
  <circle fill={p(RED)} cx="32" cy="32" r="4.500" />
  {shine('M17 22c2-5 6-9 11-10')}
</>} />
