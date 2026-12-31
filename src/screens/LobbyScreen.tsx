import { useCallback, useEffect, useMemo, useState } from 'react'
import { useApp } from '../app-context.ts'
import { SceneCanvas } from '../ui/SceneCanvas.tsx'
import { Modal } from '../ui/Modal.tsx'
import { AmberIcon, ArenaIcon, BookIcon, BoxIcon, CardsIcon, ChestIcon, GearIcon, ShopIcon, WorkshopIcon } from '../ui/Icons.tsx'
import { workshopScene } from '../art/scenes.ts'
import { SPRING_PIECES, STORY } from '../data/story.ts'
import { BookTab, CardsTab, ShopTab, WorkshopTab } from './tabs.tsx'
import { click } from '../audio.ts'
import type { Key } from '../i18n.ts'
import { loadSave, patchSave } from '../storage.ts'
import { getLevel } from '../game/levels.ts'

const TABS = [
  { id: 'shop', label: 'tabShop', icon: ShopIcon },
  { id: 'cards', label: 'tabCards', icon: CardsIcon },
  { id: 'arena', label: 'tabArena', icon: ArenaIcon },
  { id: 'workshop', label: 'tabWorkshop', icon: WorkshopIcon },
  { id: 'book', label: 'tabBook', icon: BookIcon },
] as const satisfies readonly { id: string; label: Key; icon: unknown }[]
type TabId = (typeof TABS)[number]['id']

export function LobbyScreen({ onReplayIntro, onFight }: { onReplayIntro: () => void; onFight: (level: number) => void }) {
  const { t, lang, sound, toggleLang, toggleSound } = useApp()
  const [tab, setTab] = useState<TabId>('arena')
  const [modal, setModal] = useState<'settings' | null>(null)
  const close = useCallback(() => setModal(null), [])
  const [{ level, gears, springs, springsSeen }] = useState(loadSave)
  const [shake, setShake] = useState(() => loadSave().shake)
  const area = getLevel(level).area
  const count = springs.length
  const fitting = count > springsSeen
  const scene = useMemo(() => workshopScene(count, count - springsSeen), [count, springsSeen])
  // The new piece flashes into place once; later visits just show it fitted.
  useEffect(() => { if (fitting) patchSave({ springsSeen: count }) }, [fitting, count])

  return (
    <div className="screen lobby">
      <header className="topbar">
        <span className="chip gears" title={t('gears')} aria-label={`${t('gears')}: ${gears}`}><GearIcon size="1.3em" />{gears}</span>
        <span className="chip amber" title={t('amber')} aria-label={`${t('amber')}: 0`}><AmberIcon size="1.3em" />0</span>
        <span className={`chip box ${fitting ? 'flash' : ''}`} title={t('musicBox')} aria-label={`${t('musicBox')}: ${count}/${SPRING_PIECES}`}>
          <BoxIcon size="1.3em" />{count}/{SPRING_PIECES}
        </span>
        <button className="round-btn" onClick={() => setModal('settings')} aria-label={t('settings')}><GearIcon /></button>
      </header>

      <main>
        {tab === 'arena' && (
          <div className="arena">
            <div className="diorama">
              <SceneCanvas draw={scene} className="fill" label={STORY[lang].title} />
              <div className="area-sign"><small>{t('area', area)}</small> · {STORY[lang].areas[area - 1]}</div>
            </div>
            <div className="chests">
              {[0, 1, 2].map((i) => (
                <div className="slot" key={i} aria-label={t('chest')}><ChestIcon size="1.8em" /></div>
              ))}
            </div>
            <button className="cta" onClick={() => { click(); onFight(level) }}>{t('fight', level)}</button>
          </div>
        )}
        {tab === 'shop' && <ShopTab />}
        {tab === 'cards' && <CardsTab />}
        {tab === 'workshop' && <WorkshopTab />}
        {tab === 'book' && <BookTab />}
      </main>

      <nav>
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} className={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined}
            onClick={() => { click(); setTab(id) }}>
            <Icon size="1.7em" />
            <span>{t(label)}</span>
          </button>
        ))}
      </nav>

      {modal === 'settings' && (
        <Modal title={t('settings')} closeLabel={t('close')} onClose={close}>
          <button className="row" onClick={toggleSound}><span>{t('sound')}</span><b>{t(sound ? 'soundOn' : 'soundOff')}</b></button>
          <button className="row" onClick={() => { patchSave({ shake: !shake }); setShake(!shake) }}><span>{t('shake')}</span><b>{t(shake ? 'soundOn' : 'soundOff')}</b></button>
          <button className="row" onClick={toggleLang}><span>{t('language')}</span><b>{lang.toUpperCase()}</b></button>
          <button className="row" onClick={onReplayIntro}><span>{t('replayIntro')}</span><b>▶</b></button>
        </Modal>
      )}
    </div>
  )
}
