import { useEffect, type ReactNode } from 'react'
import { CloseIcon } from './Icons.tsx'

export function Modal({ title, closeLabel, onClose, children }: {
  title: string; closeLabel: string; onClose: () => void; children: ReactNode
}) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [onClose])
  return (
    <div className="veil" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header>
          <h2>{title}</h2>
          <button className="round-btn" onClick={onClose} aria-label={closeLabel}><CloseIcon /></button>
        </header>
        {children}
      </div>
    </div>
  )
}
