import type { ReactNode } from 'react'

/** The wood-and-brass ribbon every scrolling tab opens with. */
export function TabHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="tab-head">
      <h2>{title}</h2>
      {children}
    </header>
  )
}
