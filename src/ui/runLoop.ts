import { STEP, type State } from '../game/types.ts'
import type { Renderer } from '../render/canvas.ts'

/**
 * Fixed-timestep loop: the simulation always advances in 1/60s steps, drawing follows the display.
 * Returns a disposer. `frameGap` throttles drawing for the background demo.
 */
export function runLoop(
  canvas: HTMLCanvasElement, renderer: Renderer, tick: (dt: number) => void, state: () => State,
  { frameGap = 0, paused = () => false }: { frameGap?: number; paused?: () => boolean } = {},
) {
  let raf = 0, last = performance.now(), acc = 0, drawn = last
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    // A long stall (tab switch, keyboard) must not fast-forward the battle.
    acc = Math.min(acc + (now - last) / 1000, STEP * 5)
    last = now
    if (paused()) acc = 0
    // Half a millisecond of slack keeps 60Hz screens from skipping a step on timer jitter.
    while (acc >= STEP - 0.0005) {
      tick(STEP)
      acc -= STEP
    }
    if (now - drawn < frameGap) return
    renderer.draw(state(), paused() ? 0 : Math.min((now - drawn) / 1000, 0.05))
    drawn = now
  }
  raf = requestAnimationFrame(frame)
  const ro = new ResizeObserver(() => renderer.resize())
  ro.observe(canvas)
  // Gate numbers are baked into sprites, so bake again once the display font has arrived.
  void document.fonts.load("800 30px 'Baloo 2'", 'LỬA BĂNG GIÁP FIRE ICE BRASS ×−+0123456789').then(() => renderer.rebake())
  return () => {
    cancelAnimationFrame(raf)
    ro.disconnect()
  }
}
