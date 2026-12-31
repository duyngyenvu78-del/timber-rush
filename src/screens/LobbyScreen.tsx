import { useCallback, useState } from 'react'
import { useApp } from '../app-context.ts'
import { SceneCanvas } from '../ui/SceneCanvas.tsx'
import { Modal } from '../ui/Modal.tsx'
import { AmberIcon, ArenaIcon, BookIcon, BoxIcon, CardsIcon, ChestIcon, GearIcon, ShopIcon, WorkshopIcon } from '../ui/Icons.tsx'
import { workshopScene } from '../art/scenes.ts'
import { SPRING_PIECES, STORY } from '../data/story.ts'
import { BookTab, CardsTab, ShopTab, WorkshopTab } from './tabs.tsx'
import { click } from '../audio.ts'
import type { Key } from '../i18n.ts'

const TABS = [
  { id: 'shop', label: 'tabShop', icon: ShopIcon },
  { id: 'cards', label: 'tabCards', icon: CardsIcon },
  { id: 'arena', label: 'tabArena', icon: ArenaIcon },
  { id: 'workshop', label: 'tabWorkshop', icon: WorkshopIcon },
  { id: 'book', label: 'tabBook', icon: BookIcon },
] as const satisfies readonly { id: string; label: Key; icon: unknown }[]
type TabId = (typeof TABS)[number]['id']

export function LobbyScreen({ onReplayIntro }: { onReplayIntro: () => void }) {
  const { t, lang, sound, toggleLang, toggleSound } = useApp()
  const [tab, setTab] = useState<TabId>('arena')
  const [modal, setModal] = useState<'settings' | 'fight' | null>(null)
  const close = useCallback(() => setModal(null), [])
  const level = 1

  return (
    <div className="screen lobby">
      <header className="topbar">
        <span className="chip gears" title={t('gears')} aria-label={`${t('gears')}: 0`}><GearIcon size="1.3em" />0</span>
        <span className="chip amber" title={t('amber')} aria-label={`${t('amber')}: 0`}><AmberIcon size="1.3em" />0</span>
        <span className="chip box" title={t('musicBox')} aria-label={`${t('musicBox')}: 0/${SPRING_PIECES}`}>
          <BoxIcon size="1.3em" />0/{SPRING_PIECES}
        </span>
        <button className="round-btn" onClick={() => setModal('settings')} aria-label={t('settings')}><GearIcon /></button>
      </header>

      <main>
        {tab === 'arena' && (
          <div className="arena">
            <div className="diorama">
              <SceneCanvas draw={workshopScene} className="fill" label={STORY[lang].title} />
              <div className="area-sign"><small>{t('area', 1)}</small> · {STORY[lang].areas[0]}</div>
            </div>
            <div className="chests">
              {[0, 1, 2].map((i) => (
                <div className="slot" key={i} aria-label={t('chest')}><ChestIcon size="1.8em" /></div>
              ))}
            </div>
            <button className="cta" onClick={() => { click(); setModal('fight') }}>{t('fight', level)}</button>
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
          <button className="row" onClick={toggleLang}><span>{t('language')}</span><b>{lang.toUpperCase()}</b></button>
          <button className="row" onClick={onReplayIntro}><span>{t('replayIntro')}</span><b>▶</b></button>
        </Modal>
      )}
      {modal === 'fight' && (
        <Modal title={t('fightTitle', level)} closeLabel={t('close')} onClose={close}>
          <p>{t('fightBody')}</p>
          <button className="cta" onClick={close}>{t('gotIt')}</button>
        </Modal>
      )}
    </div>
  )
}
