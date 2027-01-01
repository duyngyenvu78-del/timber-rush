/** The live try-on stage: commander, cannon, trail, soldiers and giant in any look. Shared by the shop and the wardrobe. */
import { useMemo, type ReactNode } from 'react'
import { SceneCanvas } from './SceneCanvas.tsx'
import { stageScene } from '../art/workshop.ts'
import type { Look } from '../game/skins.ts'

export function SkinPreviewStage({ look, label, focus, children }: { look: Look; label: string; focus?: string; children?: ReactNode }) {
  const key = `${look.cannon}|${look.trail}|${look.unit}|${look.squirrel}|${look.champ}`
  const stage = useMemo(() => stageScene(look), [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="stage" data-focus={focus} data-look={key}>
      <SceneCanvas draw={stage} label={label} />
      {children}
    </div>
  )
}
