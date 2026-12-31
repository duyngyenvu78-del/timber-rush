import { useEffect, useRef } from 'react'
import { useApp } from '../app-context.ts'
import { botInput } from '../game/bot.ts'
import { createState, step } from '../game/sim.ts'
import { createRenderer } from '../render/canvas.ts'
import { runLoop } from './runLoop.ts'

/** A silent AI battle that stands in for the entry gate art, at half frame rate. */
export function DemoBattle() {
  const ref = useRef<HTMLCanvasElement>(null)
  const { t } = useApp()
  const fire = t('fireGate'), ice = t('iceGate'), brass = t('brassGate')
  useEffect(() => {
    const el = ref.current!
    const order = [2, 4, 3]
    let round = 0, over = 0
    let s = createState(order[0])
    const renderer = createRenderer(el, { bare: true, labels: { level: '', fire, ice, brass, boss: '', loot: '', gears: 0, surge: '' } })
    return runLoop(el, renderer, (dt) => {
      step(s, botInput(s))
      renderer.handle(s.events)
      s.events.length = 0
      if ((s.phase === 'win' || s.phase === 'lose') && (over += dt) > 1) {
        over = 0
        s = createState(order[++round % order.length])
        renderer.reset()
      }
    }, () => s, { frameGap: 30 })
  }, [fire, ice, brass])
  return <div className="demo" aria-hidden="true"><canvas ref={ref} /></div>
}
