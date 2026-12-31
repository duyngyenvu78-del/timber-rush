/** Small synthesized music box and wooden click; no audio files. */
let ctx: AudioContext | null = null
let timer = 0
let step = 0
let enabled = true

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
  const play = enabled && !document.hidden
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

/** Browsers only allow audio after a gesture; call once at startup. */
export function initAudio() {
  addEventListener('pointerdown', () => { ctx ??= new AudioContext(); sync() })
  document.addEventListener('visibilitychange', sync)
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
