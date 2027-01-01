import { useCallback, useEffect, useState } from 'react'
import { useApp } from '../app-context.ts'
import { AmberIcon, ArenaIcon, BadgeArt, BookIcon, BoxIcon, CardsIcon, GearIcon, ShopIcon, WorkshopIcon } from '../ui/Icons.tsx'
import { SPRING_PIECES } from '../data/story.ts'
import { ArenaTab } from './ArenaTab.tsx'
import { BookTab, CardsTab, WorkshopTab } from './tabs.tsx'
import { SHOP_TABS, ShopTab, useRestore, type ShopSection } from './ShopTab.tsx'
import { ChestOpenModal } from './shop/ChestOpenModal.tsx'
import { celebrate } from '../ui/juice.ts'
import { shopAlert } from '../game/shop.ts'
import { badgeLevel, goldTrim } from '../game/perks.ts'
import { collectorFrame } from '../game/skins.ts'
import { useNow } from '../ui/useNow.ts'
import { ChapterMapModal } from '../ui/ChapterMapModal.tsx'
import { SettingsModal } from '../ui/SettingsModal.tsx'
import { WardrobeModal, type ShopGoto, type WardTab } from '../ui/WardrobeModal.tsx'
import { adsAvailable, billingAvailable } from '../monetization/hooks.ts'
import { DailyModal, LootModal, QuestModal } from './rewards.tsx'
import type { Actions, Trial } from './actions.ts'
import { autoQueue, type ChestTier, type Loot } from '../game/meta.ts'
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

/** ?shopTab= (or ?shop=) opens the shop on that section. */
const linked = () => {
  const q = new URLSearchParams(location.search)
  return SHOP_TABS.find((id) => id === (q.get('shopTab') ?? q.get('shop'))) ?? 'deals'
}

/** ?mapDemo= opens the chapter map once; storage.ts keeps such a visit out of the save. */
let mapLink = new URLSearchParams(location.search).has('mapDemo')

/** ?wardrobe=1|demo opens the wardrobe once. */
let wardrobeLink = new URLSearchParams(location.search).has('wardrobe')

export function LobbyScreen({ tab, onTab, onReplayIntro, onFight }: {
  tab: TabId
  onTab: (tab: TabId) => void
  onReplayIntro: () => void
  onFight: (level: number, trial?: Trial) => void
}) {
  const { t } = useApp()
  const [modal, setModal] = useState<'settings' | 'daily' | 'quests' | 'map' | null>(mapLink ? 'map' : null)
  const [got, setGot] = useState<{ loot: Loot; title?: string; chest?: ChestTier } | null>(null)
  const [section, setSection] = useState<ShopSection>(linked)
  const close = useCallback(() => { mapLink = false; setModal(null) }, [])
  const [wardrobe, setWardrobe] = useState<WardTab | null>(wardrobeLink ? 'combo' : null)
  const closeWardrobe = useCallback(() => { wardrobeLink = false; setWardrobe(null) }, [])
  /** The shop card the wardrobe asked to see; forgotten as soon as the player moves on by themselves. */
  const [goto, setGoto] = useState<ShopGoto | null>(null)
  const openSection = useCallback((id: ShopSection) => { setGoto(null); setSection(id) }, [])
  const toShop = useCallback((to: ShopGoto) => {
    closeWardrobe()
    setGoto(to)
    setSection('skins')
    onTab('shop')
  }, [closeWardrobe, onTab])
  // The rewards fly to the top bar as their popup goes.
  const closeLoot = useCallback(() => {
    if (got) celebrate(got.loot)
    setGot(null)
  }, [got])
  const [save, setSave] = useState(loadSave)
  const act = useCallback<Actions['act']>((rule) => {
    const next = rule(loadSave(), Date.now())
    if (!next) return
    writeSave(next)
    setSave(next)
  }, [])
  const take = useCallback<Actions['take']>((rule, title, chest) => {
    const result = rule(loadSave(), Date.now())
    if (!result) return
    writeSave(result.meta)
    setSave(result.meta)
    setGot({ loot: result.loot, title, chest })
  }, [])
  const actions = { save, act, take }
  const restore = useRestore(actions)
  // Also moves the dot on at midnight while the lobby stays open.
  const now = useNow()
  const alert = shopAlert(save, now, adsAvailable())
  // The monthly card's queue starts the next chest by itself.
  useEffect(() => act(autoQueue), [now, save, act])
  const badge = badgeLevel(save)
  const frame = goldTrim(save) ? 'gold' : collectorFrame(save.collectorClaimed)
  const { gears, amber, springs } = save
  const count = springs.length
  // Fixed for this visit, so re-reading the save does not replay the flash.
  const [fresh] = useState(() => Math.max(0, count - save.springsSeen))
  const fitting = fresh > 0
  // The new piece flashes into place once; later visits just show it fitted.
  useEffect(() => { if (fitting) patchSave({ springsSeen: count }) }, [fitting, count])

  return (
    <div className="screen lobby">
      <header className={`topbar ${goldTrim(save) ? 'trim' : ''}`}>
        {([['gears', gears, GearIcon], ['amber', amber, AmberIcon]] as const).map(([id, value, Icon]) => (
          <button key={id} className={`chip ${id}`} title={t('getMore', t(id))} aria-label={`${t(id)}: ${value}. ${t('getMore', t(id))}`}
            onClick={() => { click(); setSection('currency'); onTab('shop') }}>
            <Icon size="1.2em" />{value}<i aria-hidden="true">+</i>
          </button>
        ))}
        <span className={`chip box ${fitting ? 'flash' : ''}`} title={t('musicBox')} aria-label={`${t('musicBox')}: ${count}/${SPRING_PIECES}`}>
          <BoxIcon size="1.2em" />{count}/{SPRING_PIECES}
        </span>
        {(badge > 0 || frame !== 'none') && (
          <button className={`badge-btn ${frame}`} aria-label={`${t('badgeTitle')} · ${t('badgeLv', badge)}`} title={t('badgeTitle')}
            onClick={() => { click(); setSection('perks'); onTab('shop') }}>
            <BadgeArt level={badge} />
          </button>
        )}
        <button className="round-btn settings-btn" onClick={() => setModal('settings')} aria-label={t('settings')}><GearIcon /></button>
      </header>

      <main>
        {tab === 'arena' && (
          <ArenaTab {...actions} fitting={fresh} onFight={onFight} onDaily={() => setModal('daily')} onQuests={() => setModal('quests')} onMap={() => setModal('map')} onWardrobe={setWardrobe} />
        )}
        {tab === 'shop' && <ShopTab key={goto ? JSON.stringify(goto) : ''} {...actions} section={section} onSection={openSection} onFight={onFight} goto={goto}
            onWardrobe={() => setWardrobe('combo')} />}
        {tab === 'cards' && <CardsTab {...actions} />}
        {tab === 'workshop' && <WorkshopTab {...actions} />}
        {tab === 'book' && <BookTab {...actions} />}
      </main>

      <nav>
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} className={`${id === 'arena' ? 'hub' : ''} ${tab === id ? 'on' : ''} ${id === 'shop' && alert ? 'alert' : ''}`} aria-current={tab === id ? 'page' : undefined}
            onClick={() => { click(); setGoto(null); onTab(id) }}>
            <Icon size={id === 'arena' ? '28px' : '1.7em'} />
            <span>{t(label)}</span>
          </button>
        ))}
      </nav>

      {modal === 'map' && (
        <ChapterMapModal level={save.level} springs={save.springs} actSeals={save.actSeals} onClose={close} onPlay={(level) => { close(); onFight(level) }} />
      )}
      {wardrobe && (
        <WardrobeModal save={save} act={act} now={Date.now()} start={wardrobe} onClose={closeWardrobe} onShop={toShop}
          onFight={(level, trial) => { closeWardrobe(); onFight(level, trial) }} />
      )}
      {modal === 'daily' && <DailyModal {...actions} onClose={close} />}
      {modal === 'quests' && <QuestModal {...actions} onClose={close} />}
      {got && (got.chest
        ? <ChestOpenModal tier={got.chest} loot={got.loot} title={got.title} onClose={closeLoot} />
        : <LootModal loot={got.loot} title={got.title} onClose={closeLoot} />)}
      {modal === 'settings' && (
        <SettingsModal onClose={close} onReplayIntro={() => { close(); onReplayIntro() }}>
          {billingAvailable() && <button className="row restore" onClick={restore.run}><span>{t('restore')}</span><b>↻</b></button>}
          {restore.note && <p className="note" role="status">{restore.note}</p>}
        </SettingsModal>
      )}
    </div>
  )
}
