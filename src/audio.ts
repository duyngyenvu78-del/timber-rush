/** Small synthesized music box and wooden click; no audio files. */
let ctx: AudioContext | null = null
let timer = 0
let step = 0
let enabled = true
let music = true
let unlocked = false

const TUNE = [72, 76, 79, 76, 81, 79, 0, 76, 74, 77, 81, 77, 79, 74, 0, 0]

function tone(midi: number, dur: number, vol: number, type: OscillatorType) {
  if (!ctx) return
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.value = 440 * 2 ** ((midi - 69) / 12)
  g.gain.setValueAtTime(vol, ctx.currentTime)
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur)
  o.connect(g).connect(ctx.destination)
  o.start()
  o.stop(ctx.currentTime + dur)
}

function sync() {
  if (!ctx) return
  const play = enabled && music && !document.hidden
  if (play && !timer) {
    void ctx.resume()
    timer = window.setInterval(() => {
      const n = TUNE[step++ % TUNE.length]
      if (n) tone(n, 1.1, 0.035, 'sine')
    }, 420)
  } else if (!play && timer) {
    clearInterval(timer)
    timer = 0
  }
}

/** iOS keeps the context muted until a buffer is started inside a touch. */
function unlock() {
  ctx ??= new AudioContext()
  if (ctx.state !== 'running') void ctx.resume()
  if (!unlocked) {
    const src = ctx.createBufferSource()
    src.buffer = ctx.createBuffer(1, 1, 22050)
    src.connect(ctx.destination)
    src.start()
    unlocked = true
  }
  sync()
}

/** Browsers only allow audio after a gesture; call once at startup. */
export function initAudio() {
  for (const type of ['pointerdown', 'touchend', 'keydown']) addEventListener(type, unlock)
  document.addEventListener('visibilitychange', sync)
}

/** The shared context for sound effects, or null while muted or not yet allowed. */
export const audio = () => (enabled ? ctx : null)

/** The music box rests during battles. */
export function setMusic(on: boolean) {
  music = on
  sync()
}

export function setSound(on: boolean) {
  enabled = on
  sync()
}

export function click() {
  if (!enabled) return
  ctx ??= new AudioContext()
  tone(57, 0.09, 0.12, 'triangle')
}
