import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CloseIcon } from './Icons.tsx'

export function Modal({ title, closeLabel, onClose, children, className = '', aside }: {
  title: string; closeLabel: string; onClose: () => void; children: ReactNode; className?: string
  /** Shown in the header beside the title. */
  aside?: ReactNode
}) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [onClose])
  // Portalled to the game frame, so a popup opened from inside a tab still covers the whole screen.
  return createPortal(
    <div className="veil" onClick={onClose}>
      <div className={`modal ${className}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header>
          <h2>{title}</h2>
          {aside}
          <button className="round-btn" onClick={onClose} aria-label={closeLabel}><CloseIcon /></button>
        </header>
        {children}
      </div>
    </div>,
    document.getElementById('root')!,
  )
}
