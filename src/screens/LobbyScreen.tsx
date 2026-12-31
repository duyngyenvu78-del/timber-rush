import { useCallback, useEffect, useState } from 'react'
import { useApp } from '../app-context.ts'
import { AmberIcon, ArenaIcon, BackIcon, BookIcon, BoxIcon, CardsIcon, GearIcon, ShopIcon, WorkshopIcon } from '../ui/Icons.tsx'
import { SPRING_PIECES } from '../data/story.ts'
import { ArenaTab } from './ArenaTab.tsx'
import { BookTab, CardsTab, WorkshopTab } from './tabs.tsx'
import { ShopTab, useRestore } from './ShopTab.tsx'
import { SettingsModal } from '../ui/SettingsModal.tsx'
import { billingAvailable } from '../monetization/hooks.ts'
import { DailyModal, LootModal, QuestModal } from './rewards.tsx'
import type { Actions, Trial } from './actions.ts'
import type { Loot } from '../game/meta.ts'
import { click } from '../audio.ts'
import type { Key } from '../i18n/index.ts'
import { loadSave, patchSave, writeSave } from '../storage.ts'

const TABS = [
  { id: 'shop', label: 'tabShop', icon: ShopIcon },
  { id: 'cards', label: 'tabCards', icon: CardsIcon },
  { id: 'arena', label: 'tabArena', icon: ArenaIcon },
  { id: 'workshop', label: 'tabWorkshop', icon: WorkshopIcon },
  { id: 'book', label: 'tabBook', icon: BookIcon },
] as const satisfies readonly { id: string; label: Key; icon: unknown }[]
export type TabId = (typeof TABS)[number]['id']

export function LobbyScreen({ tab, onTab, onExit, onReplayIntro, onFight }: {
  tab: TabId
  onTab: (tab: TabId) => void
  /** Back to the title screen. */
  onExit: () => void
  onReplayIntro: () => void
  onFight: (level: number, trial?: Trial) => void
}) {
  const { t } = useApp()
  const [modal, setModal] = useState<'settings' | 'daily' | 'quests' | null>(null)
  const [got, setGot] = useState<{ loot: Loot; title?: string } | null>(null)
  const close = useCallback(() => setModal(null), [])
  const closeLoot = useCallback(() => setGot(null), [])
  const [save, setSave] = useState(loadSave)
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
        <button className="round-btn back-btn" onClick={onExit} aria-label={t('backToTitle')} title={t('backToTitle')}><BackIcon /></button>
        {([['gears', gears, GearIcon], ['amber', amber, AmberIcon]] as const).map(([id, value, Icon]) => (
          <button key={id} className={`chip ${id}`} title={t('getMore', t(id))} aria-label={`${t(id)}: ${value}. ${t('getMore', t(id))}`}
            onClick={() => { click(); onTab('shop') }}>
            <Icon size="1.2em" />{value}<i aria-hidden="true">+</i>
          </button>
        ))}
        <span className={`chip box ${fitting ? 'flash' : ''}`} title={t('musicBox')} aria-label={`${t('musicBox')}: ${count}/${SPRING_PIECES}`}>
          <BoxIcon size="1.2em" />{count}/{SPRING_PIECES}
        </span>
        <button className="round-btn settings-btn" onClick={() => setModal('settings')} aria-label={t('settings')}><GearIcon /></button>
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
            onClick={() => { click(); onTab(id) }}>
            <Icon size="1.7em" />
            <span>{t(label)}</span>
          </button>
        ))}
      </nav>

      {modal === 'daily' && <DailyModal {...actions} onClose={close} />}
      {modal === 'quests' && <QuestModal {...actions} onClose={close} />}
      {got && <LootModal loot={got.loot} title={got.title} onClose={closeLoot} />}
      {modal === 'settings' && (
        <SettingsModal onClose={close} onReplayIntro={onReplayIntro} onExit={onExit}>
          {billingAvailable() && <button className="row restore" onClick={restore.run}><span>{t('restore')}</span><b>↻</b></button>}
          {restore.note && <p className="note" role="status">{restore.note}</p>}
        </SettingsModal>
      )}
    </div>
  )
}
