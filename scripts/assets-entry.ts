import '../src/fonts.css'
import { drawIcon, drawOg } from '../src/art/icon.ts'

async function render(withKeyart: boolean) {
  await document.fonts.load("800 40px 'Baloo 2'", 'ĐẠI BÁC HẠT DẺ Timber')
  let art: HTMLImageElement | undefined
  if (withKeyart) {
    art = new Image()
    art.src = '/art/keyart-cover.png'
    await art.decode()
  }
  const png = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d')!)
    return c.toDataURL('image/png')
  }
  const icon = (n: number) => png(n, n, (x) => drawIcon(x, n))
  return {
    'icon-1024.png': icon(1024),
    'icon-512.png': icon(512),
    'icon-192.png': icon(192),
    'icon-maskable-512.png': png(512, 512, (x) => drawIcon(x, 512, 0.78)),
    'apple-touch-icon-180.png': icon(180),
    'og-cover-1200x630.png': png(1200, 630, (x) => drawOg(x, art)),
  }
}
Object.assign(window, { render })
