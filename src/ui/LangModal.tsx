import { useApp } from '../app-context.ts'
import { LANGS, LANG_NAMES } from '../i18n.ts'
import { click } from '../audio.ts'
import { Modal } from './Modal.tsx'

export function LangModal({ onClose }: { onClose: () => void }) {
  const { t, lang, setLang } = useApp()
  return (
    <Modal title={t('language')} closeLabel={t('close')} onClose={onClose}>
      <div className="langs">
        {LANGS.map((code) => (
          <button key={code} lang={code} data-lang={code} className={code === lang ? 'on' : ''} aria-pressed={code === lang}
            onClick={() => { click(); void setLang(code).then(onClose) }}>
            {LANG_NAMES[code]}
          </button>
        ))}
      </div>
    </Modal>
  )
}
