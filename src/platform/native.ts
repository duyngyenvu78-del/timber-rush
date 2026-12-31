/**
 * Safe wrapper around Capacitor. No @capacitor package is imported: inside the native shell the bridge
 * puts `window.Capacitor` (and every installed plugin) on the page; on the web all of this does nothing.
 */
type Plugin = Record<string, ((arg?: unknown) => unknown) | undefined>
interface Bridge {
  isNativePlatform?: () => boolean
  getPlatform?: () => string
  Plugins?: Record<string, Plugin | undefined>
}

const bridge = () => (globalThis as { Capacitor?: Bridge }).Capacitor
export const isNative = () => bridge()?.isNativePlatform?.() === true

/** Calls a plugin method if it is there; a missing or failing plugin is never fatal. */
async function call(plugin: string, method: string, arg?: unknown) {
  if (!isNative()) return
  const target = bridge()?.Plugins?.[plugin]
  try {
    await target?.[method]?.(arg)
  } catch {
    /* plugin not installed, or not supported on this device */
  }
}

export function initNative() {
  if (!isNative()) return
  void call('ScreenOrientation', 'lock', { orientation: 'portrait' })
  void call('StatusBar', 'hide')
  void call('SplashScreen', 'hide')
  const app = bridge()?.Plugins?.App
  // Android back: close what is open (Escape), pause a battle, or leave from the lobby.
  const back = () => {
    if (document.querySelector('.veil, .battle')) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape' }))
    else void call('App', 'exitApp')
  }
  ;(app?.addListener as ((name: string, fn: () => void) => void) | undefined)?.('backButton', back)
}
