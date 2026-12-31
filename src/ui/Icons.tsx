import type { ReactNode } from 'react'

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
export const BoltIcon = icon(<path fill="currentColor" d="M13 2L5 14h6l-1 8 9-12h-6z" />)
export const CloseIcon = icon(<path d="M6 6l12 12M18 6L6 18" />)
export const SkipIcon = icon(<path d="M5 5l8 7-8 7zM17 5v14" />)
export const LockIcon = icon(<><rect {...soft} x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>)
export const CalendarIcon = icon(<><rect {...soft} x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4M9 13h6l-3 6" /></>)
export const QuestIcon = icon(<><rect {...soft} x="5" y="4" width="14" height="17" rx="2" /><path d="M9 3h6v3H9zM8.5 11l1.5 1.5 3-3M8.5 17l1.5 1.5 3-3" /></>)
