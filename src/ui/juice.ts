/** Rewards fly on a curve from the last tap to their counter in the top bar, then the gain pops under it. */
import { coinSound } from '../audio/sound.ts'
import type { Loot } from '../game/meta.ts'

let tap: [number, number] | null = null
if (typeof addEventListener === 'function') addEventListener('pointerdown', (e) => { tap = [e.clientX, e.clientY] }, true)

function fly(kind: 'gears' | 'amber', amount: number) {
  const root = document.getElementById('root')
  const chip = document.querySelector(`.topbar .chip.${kind}`)
  const icon = chip?.querySelector('svg')
  if (!root || !chip || !icon) return
  const frame = root.getBoundingClientRect(), to = icon.getBoundingClientRect()
  const [sx, sy] = tap ?? [frame.left + frame.width / 2, frame.top + frame.height / 2]
  const tx = to.left + to.width / 2 - frame.left, ty = to.top + to.height / 2 - frame.top
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

  const arrive = () => {
    chip.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }], 260)
    const pop = document.createElement('b')
    pop.className = `gain ${kind}`
    pop.textContent = `+${amount}`
    pop.style.left = `${tx}px`
    pop.style.top = `${ty}px`
    root.append(pop)
    setTimeout(() => pop.remove(), 1100)
  }
  if (calm) return arrive()

  const count = Math.min(12, 5 + Math.floor(amount / 60))
  for (let i = 0; i < count; i++) {
    const bit = document.createElement('span')
    bit.className = `fly ${kind}`
    bit.append(icon.cloneNode(true))
    root.append(bit)
    const x = sx - frame.left + (Math.random() - 0.5) * 70, y = sy - frame.top + (Math.random() - 0.5) * 40
    // The control point pulls each piece sideways, so the stream fans out before it gathers.
    const cx = (x + tx) / 2 + (Math.random() - 0.5) * 220, cy = Math.min(y, ty) + Math.abs(y - ty) * 0.35
    const at = (t: number) => {
      const u = 1 - t
      return `translate(${u * u * x + 2 * u * t * cx + t * t * tx}px, ${u * u * y + 2 * u * t * cy + t * t * ty}px) translate(-50%, -50%) scale(${1.3 - t * 0.4})`
    }
    const run = bit.animate(Array.from({ length: 11 }, (_, k) => ({ transform: at(k / 10) })),
      { duration: 620 + Math.random() * 220, delay: i * 45, easing: 'cubic-bezier(.45,0,.8,.7)', fill: 'both' })
    run.onfinish = () => {
      bit.remove()
      coinSound(i * 2)
      if (i === 0) arrive()
    }
  }
}

export function celebrate(loot: Loot) {
  if (loot.gears) fly('gears', loot.gears)
  if (loot.amber) fly('amber', loot.amber)
}
