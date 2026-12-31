/** The web stand-in for the ad SDK. Real SDKs never show this. */
import { useEffect, useState } from 'react'
import { useApp } from '../app-context.ts'
import { PLACEMENTS, SANDBOX_AD_MS, onSandbox, type SandboxRequest } from '../monetization/hooks.ts'
import { click } from '../audio.ts'

export function SandboxStore() {
  const { t, lang } = useApp()
  const [request, setRequest] = useState<SandboxRequest | null>(null)
  useEffect(() => {
    onSandbox((r) => {
      setRequest((busy) => {
        // One ad at a time: a second request is refused.
        if (busy && busy.done !== r.done) { r.done(false); return busy }
        return r
      })
    })
    return () => onSandbox(null)
  }, [])
  const finish = (ok: boolean) => {
    request?.done(ok)
    setRequest(null)
  }
  useEffect(() => {
    if (!request) return
    const id = setTimeout(() => finish(true), SANDBOX_AD_MS)
    return () => clearTimeout(id)
  }, [request]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!request) return null
  return (
    <div className="veil sandbox">
      <div className="modal result" role="dialog" aria-modal="true" aria-label={t('adTitle')}>
        <h3>{t('adTitle')}</h3>
        <p>{t('adNote', (SANDBOX_AD_MS / 1000).toLocaleString(lang))}</p>
        <span className="loader" data-placement={request.placement} data-unit={PLACEMENTS[request.placement].android}>
          <i style={{ animationDuration: `${SANDBOX_AD_MS}ms` }} />
        </span>
        {/* Closing early earns nothing, like a real rewarded ad. */}
        <button className="link" onClick={() => { click(); finish(false) }}>{t('close')}</button>
      </div>
    </div>
  )
}
