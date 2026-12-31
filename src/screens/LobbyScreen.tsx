import { useCallback, useEffect, useState } from 'react'
import { useApp } from '../app-context.ts'
import { Modal } from '../ui/Modal.tsx'
import { AmberIcon, ArenaIcon, BookIcon, BoxIcon, CardsIcon, GearIcon, ShopIcon, WorkshopIcon } from '../ui/Icons.tsx'
import { SPRING_PIECES } from '../data/story.ts'
import { ArenaTab } from './ArenaTab.tsx'
import { BookTab, CardsTab, WorkshopTab } from './tabs.tsx'
import { ShopTab, useRestore } from './ShopTab.tsx'
import { LangModal } from '../ui/LangModal.tsx'
import { billingAvailable } from '../monetization/hooks.ts'
import { DailyModal, LootModal, QuestModal } from './rewards.tsx'
import type { Actions, Trial } from './actions.ts'
import type { Loot } from '../game/meta.ts'
import { click } from '../audio.ts'
import type { Key } from '../i18n.ts'
import { loadSave, patchSave, writeSave } from '../storage.ts'

const TABS = [
  { id: 'shop', label: 'tabShop', icon: ShopIcon },
  { id: 'cards', label: 'tabCards', icon: CardsIcon },
  { id: 'arena', label: 'tabArena', icon: ArenaIcon },
  { id: 'workshop', label: 'tabWorkshop', icon: WorkshopIcon },
  { id: 'book', label: 'tabBook', icon: BookIcon },
] as const satisfies readonly { id: string; label: Key; icon: unknown }[]
type TabId = (typeof TABS)[number]['id']

export function LobbyScreen({ onReplayIntro, onFight }: { onReplayIntro: () => void; onFight: (level: number, trial?: Trial) => void }) {
  const { t, lang, sound, toggleSound } = useApp()
  const [tab, setTab] = useState<TabId>('arena')
  const [modal, setModal] = useState<'settings' | 'daily' | 'quests' | 'lang' | null>(null)
  const [got, setGot] = useState<{ loot: Loot; title?: string } | null>(null)
  const close = useCallback(() => setModal(null), [])
  const closeLoot = useCallback(() => setGot(null), [])
  const [save, setSave] = useState(loadSave)
  const [shake, setShake] = useState(() => loadSave().shake)
  const act = useCallback<Actions['act']>((rule) => {
    const next = rule(loadSave(), Date.now())
    if (!next) return
    writeSave(next)
    setSave(next)
  }, [])
  const take = useCallback<Actions['take']>((rule, title) => {
    const result = rule(loadSave(), Date.now())
    if (!result) return
    writeSave(result.meta)
    setSave(result.meta)
    setGot({ loot: result.loot, title })
  }, [])
  const actions = { save, act, take }
  const restore = useRestore(actions)
  const { gears, amber, springs } = save
  const count = springs.length
  // Fixed for this visit, so re-reading the save does not replay the flash.
  const [fresh] = useState(() => Math.max(0, count - save.springsSeen))
  const fitting = fresh > 0
  // The new piece flashes into place once; later visits just show it fitted.
  useEffect(() => { if (fitting) patchSave({ springsSeen: count }) }, [fitting, count])

  return (
    <div className="screen lobby">
      <header className="topbar">
        <span className="chip gears" title={t('gears')} aria-label={`${t('gears')}: ${gears}`}><GearIcon size="1.3em" />{gears}</span>
        <span className="chip amber" title={t('amber')} aria-label={`${t('amber')}: ${amber}`}><AmberIcon size="1.3em" />{amber}</span>
        <span className={`chip box ${fitting ? 'flash' : ''}`} title={t('musicBox')} aria-label={`${t('musicBox')}: ${count}/${SPRING_PIECES}`}>
          <BoxIcon size="1.3em" />{count}/{SPRING_PIECES}
        </span>
        <button className="round-btn" onClick={() => setModal('settings')} aria-label={t('settings')}><GearIcon /></button>
      </header>

      <main>
        {tab === 'arena' && (
          <ArenaTab {...actions} fitting={fresh} onFight={onFight} onDaily={() => setModal('daily')} onQuests={() => setModal('quests')} />
        )}
        {tab === 'shop' && <ShopTab {...actions} />}
        {tab === 'cards' && <CardsTab {...actions} />}
        {tab === 'workshop' && <WorkshopTab {...actions} />}
        {tab === 'book' && <BookTab {...actions} />}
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

      {modal === 'daily' && <DailyModal {...actions} onClose={close} />}
      {modal === 'quests' && <QuestModal {...actions} onClose={close} />}
      {modal === 'lang' && <LangModal onClose={close} />}
      {got && <LootModal loot={got.loot} title={got.title} onClose={closeLoot} />}
      {modal === 'settings' && (
        <Modal title={t('settings')} closeLabel={t('close')} onClose={close}>
          <button className="row" onClick={toggleSound}><span>{t('sound')}</span><b>{t(sound ? 'soundOn' : 'soundOff')}</b></button>
          <button className="row" onClick={() => { patchSave({ shake: !shake }); setShake(!shake) }}><span>{t('shake')}</span><b>{t(shake ? 'soundOn' : 'soundOff')}</b></button>
          <button className="row" onClick={() => setModal('lang')}><span>{t('language')}</span><b>{lang.toUpperCase()}</b></button>
          <button className="row" onClick={onReplayIntro}><span>{t('replayIntro')}</span><b>▶</b></button>
          {billingAvailable() && <button className="row restore" onClick={restore.run}><span>{t('restore')}</span><b>↻</b></button>}
          {restore.note && <p className="note" role="status">{restore.note}</p>}
          <a className="row" href={`./privacy.html?lang=${lang === 'vi' ? 'vi' : 'en'}`} target="_blank" rel="noreferrer"><span>{t('privacy')}</span><b>›</b></a>
        </Modal>
      )}
    </div>
  )
}
