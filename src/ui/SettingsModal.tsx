import { useEffect, useState, type ReactNode } from 'react'
import { useApp } from '../app-context.ts'
import { LANGS, LANG_NAMES, type Lang } from '../i18n/index.ts'
import { click } from '../audio.ts'
import { loadSave, patchSave } from '../storage.ts'
import { Modal } from './Modal.tsx'

function countryName(code: string, lang: Lang) {
  try {
    return new Intl.DisplayNames([lang], { type: 'region' }).of(code) ?? code
  } catch {
    return code
  }
}

const TOAST_MS = 2600

function Language() {
  const { t, lang, languageMode, country, byZone, setLang, setAutoLang, refreshLocation } = useApp()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<{ ok: boolean; detail: string } | null>(null)
  const auto = languageMode === 'auto'

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), TOAST_MS)
    return () => clearTimeout(id)
  }, [toast])

  const refresh = async () => {
    click()
    setBusy(true)
    setToast(null)
    // A spinner that only flickers reads as "nothing happened".
    const [result] = await Promise.all([refreshLocation(), new Promise((done) => setTimeout(done, 450))])
    setBusy(false)
    setToast(result)
  }
  const pick = (next: Lang | 'auto') => {
    click()
    setToast(null)
    void (next === 'auto' ? setAutoLang() : setLang(next)).then(() => setOpen(false))
  }

  return (
    <section className="lang-panel" aria-label={t('language')}>
      <h3>{t('language')}</h3>
      <p className="lang-now" role="status" data-mode={languageMode}>
        <b>{t(auto ? 'autoShort' : 'manualShort')}</b>
        {auto && <span> · {byZone && `${t('fromZone')} · `}{country ? countryName(country, lang) : t('fromDevice')}</span>}
        <span> ({LANG_NAMES[lang]})</span>
      </p>
      {auto && (
        <>
          <button className="refresh" onClick={refresh} disabled={busy} aria-busy={busy}>
            <i className={busy ? 'spin' : ''} aria-hidden="true">↻</i>{t(busy ? 'refreshing' : 'refreshLocation')}
          </button>
          {/* The result takes the note's place for a moment, so the panel does not grow. */}
          {toast ? (
            <p className={`toast ${toast.ok ? '' : 'bad'}`} role="status">
              {t(toast.ok ? 'locationUpdated' : 'locationFailed')} ({toast.detail})
            </p>
          ) : <small>{t('locationNote')}</small>}
        </>
      )}
      <button className="lang-more" onClick={() => { click(); setOpen(!open) }} aria-expanded={open}>
        <span>{t('langChoice')}</span>
        <b>{auto ? t('autoByLocation') : LANG_NAMES[lang]}</b>
        <i aria-hidden="true">{open ? '▴' : '▾'}</i>
      </button>
      {open && (
        <div className="langs">
          <button data-lang="auto" className={auto ? 'on' : ''} aria-pressed={auto} onClick={() => pick('auto')}>
            {t('autoByLocation')}
          </button>
          {LANGS.map((code) => {
            const on = !auto && code === lang
            return (
              <button key={code} lang={code} data-lang={code} className={on ? 'on' : ''} aria-pressed={on} onClick={() => pick(code)}>
                {LANG_NAMES[code]}
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}

/** Shared by the entry gate and the lobby. `children` are the rows only the lobby has. */
export function SettingsModal({ onClose, onReplayIntro, onExit, onDemo, children }: {
  onClose: () => void
  onReplayIntro: () => void
  /** Only the lobby can go back to the title screen. */
  onExit?: () => void
  /** The gate redraws its backdrop when this changes. */
  onDemo?: (on: boolean) => void
  children?: ReactNode
}) {
  const { t, lang, sound, toggleSound } = useApp()
  const [shake, setShake] = useState(() => loadSave().shake)
  const [demo, setDemo] = useState(() => loadSave().demo)
  const onOff = (on: boolean) => <b className={`switch ${on ? 'on' : ''}`}>{t(on ? 'soundOn' : 'soundOff')}</b>

  return (
    <Modal title={t('settings')} closeLabel={t('close')} onClose={onClose} className="settings">
      <Language />
      <button className="row" onClick={toggleSound} aria-pressed={sound}><span>{t('sound')}</span>{onOff(sound)}</button>
      <button className="row" onClick={() => { patchSave({ shake: !shake }); setShake(!shake) }} aria-pressed={shake}>
        <span>{t('shake')}</span>{onOff(shake)}
      </button>
      <button className="row demo-toggle" onClick={() => { patchSave({ demo: !demo }); setDemo(!demo); onDemo?.(!demo) }} aria-pressed={demo}>
        <span>{t('demo')}</span>{onOff(demo)}
      </button>
      <button className="row" onClick={onReplayIntro}><span>{t('replayIntro')}</span><b>▶</b></button>
      {onExit && <button className="row to-title" onClick={onExit}><span>{t('backToTitle')}</span><b>⌂</b></button>}
      {children}
      <a className="row" href={`./privacy.html?lang=${lang === 'vi' ? 'vi' : 'en'}`} target="_blank" rel="noreferrer">
        <span>{t('privacy')}</span><b>›</b>
      </a>
    </Modal>
  )
}
