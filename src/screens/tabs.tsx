import { useApp } from '../app-context.ts'
import { SceneCanvas } from '../ui/SceneCanvas.tsx'
import { AmberIcon, ArenaIcon, BoxIcon, CardsIcon, ChestIcon, GateIcon, GearIcon, LockIcon, WorkshopIcon } from '../ui/Icons.tsx'
import { beetleKing, bombDragonfly, oakTurtle, woodBeetle } from '../art/characters.ts'
import { STORY } from '../data/story.ts'
import { loadSave } from '../storage.ts'
import { getLevel } from '../game/levels.ts'
import type { Key } from '../i18n.ts'
import type { Ctx } from '../art/prims.ts'

type Row = { name: Key; note: Key; icon: typeof GearIcon; tone: string }

function Preview({ title, lead, rows, level }: { title: Key; lead: Key; rows: Row[]; level?: boolean }) {
  const { t } = useApp()
  return (
    <section className="page">
      <h2>{t(title)}</h2>
      <p className="lead">{t(lead)}</p>
      {rows.map(({ name, note, icon: Icon, tone }) => (
        <article className="item" key={name}>
          <span className={`token ${tone}`}><Icon size="60%" /></span>
          <div>
            <h3>{t(name)}{level && <em>{t('lv', 1)}</em>}</h3>
            <p>{t(note)}</p>
          </div>
        </article>
      ))}
    </section>
  )
}

export const ShopTab = () => (
  <Preview title="tabShop" lead="shopLead" rows={[
    { name: 'shop1', note: 'shop1d', icon: ChestIcon, tone: 'wood' },
    { name: 'shop2', note: 'shop2d', icon: AmberIcon, tone: 'amber' },
    { name: 'shop3', note: 'shop3d', icon: ArenaIcon, tone: 'red' },
  ]} />
)
export const CardsTab = () => (
  <Preview title="tabCards" lead="cardsLead" level rows={[
    { name: 'card1', note: 'card1d', icon: GateIcon, tone: 'red' },
    { name: 'card2', note: 'card2d', icon: GateIcon, tone: 'navy' },
    { name: 'card3', note: 'card3d', icon: GateIcon, tone: 'amber' },
    { name: 'card4', note: 'card4d', icon: CardsIcon, tone: 'sage' },
  ]} />
)
export const WorkshopTab = () => (
  <Preview title="tabWorkshop" lead="workLead" level rows={[
    { name: 'work1', note: 'work1d', icon: ArenaIcon, tone: 'amber' },
    { name: 'work2', note: 'work2d', icon: WorkshopIcon, tone: 'sage' },
    { name: 'work3', note: 'work3d', icon: BoxIcon, tone: 'wood' },
  ]} />
)

const portrait = (art: (x: Ctx, ox: number, oy: number, s: number) => void, k: number, dy: number) =>
  (x: Ctx, w: number, h: number) => art(x, w / 2, h / 2 + (dy * w) / 100, (w / 100) * k)
const FOES: Record<string, ReturnType<typeof portrait>> = {
  beetle: portrait(woodBeetle, 0.52, 7),
  turtle: portrait(oakTurtle, 0.43, 0),
  dragonfly: portrait(bombDragonfly, 0.48, -4),
  king: portrait((x, ox, oy, s) => beetleKing(x, ox, oy, s, 0.5), 0.27, 8),
}

export function BookTab() {
  const { t, lang } = useApp()
  const story = STORY[lang]
  const save = loadSave()
  const here = getLevel(save.level).area - 1
  const foes = [...story.giants, { id: 'king', ...story.king }]
  return (
    <section className="page">
      <h2>{t('tabBook')}</h2>
      <p className="lead">{t('bookLead')}</p>
      <h4>{t('bookStory')}</h4>
      <div className="paper"><h3>{story.title}</h3><p>{story.synopsis}</p></div>
      <h4>{t('bookFoes')}</h4>
      {foes.map((f) => (
        <article className="item" key={f.id}>
          <span className={`token portrait ${f.id === 'king' ? 'navy' : ''}`}><SceneCanvas draw={FOES[f.id]} /></span>
          <div><h3>{f.name}</h3><p>{f.note}</p></div>
        </article>
      ))}
      <h4>{t('bookAreas')}</h4>
      {story.areas.map((name, i) => (
        <article className={`item ${i > here ? 'locked' : ''}`} key={name}>
          <span className="token wood">{i > here ? <LockIcon size="55%" /> : <b>{i + 1}</b>}</span>
          <div>
            <h3>{name}{(i === here || i > here) && <em>{t(i > here ? 'bookLocked' : 'bookHere')}</em>}</h3>
            <p>{story.areaNotes[i]}</p>
          </div>
        </article>
      ))}
    </section>
  )
}
