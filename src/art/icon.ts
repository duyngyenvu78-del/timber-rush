import { C } from './palette.ts'
import { TAU, block, gear, glow, poly, rrect, shadow, planks, type Ctx } from './prims.ts'
import { beetleKing, cannon, chestnut, musicBox, squirrel } from './characters.ts'
import { dust } from './scenes.ts'

/** App icon: squirrel close-up with the orange cannon. No text. Safe for maskable crop. */
export function drawIcon(x: Ctx, size: number, zoom = 1) {
  x.save()
  x.scale(size / 1024, size / 1024)
  const bg = x.createRadialGradient(470, 380, 60, 512, 512, 760)
  bg.addColorStop(0, '#a9cfa4')
  bg.addColorStop(0.55, C.sage)
  bg.addColorStop(1, '#4a6a50')
  x.fillStyle = bg
  x.fillRect(0, 0, 1024, 1024)
  x.save()
  x.translate(512, 470)
  for (let i = 0; i < 14; i++) {
    x.rotate(TAU / 14)
    poly(x, [0, 0, -60, -800, 60, -800])
    x.fillStyle = 'rgba(255,244,214,.09)'
    x.fill()
  }
  x.restore()
  // zoom < 1 pulls the heroes inside the maskable safe circle
  x.translate(512, 540)
  x.scale(zoom, zoom)
  x.translate(-512, -540)
  shadow(x, 512, 860, 400, 70, 0.4)
  squirrel(x, 455, 845, 2.55, 0.5, false)
  cannon(x, 682, 888, 1.92, 0, -0.5)
  x.restore()
}

/** 1200×630 share card. `art` replaces the drawn right side when a painted cover exists. */
export function drawOg(x: Ctx, art?: HTMLImageElement) {
  planks(x, 0, 0, 1200, 630, '#e6bb82', 90, 17, true)
  glow(x, 850, 250, 560, '255,238,180', 0.95)
  if (art) {
    const s = Math.max(1200 / art.width, 630 / art.height)
    x.drawImage(art, (1200 - art.width * s) / 2, (630 - art.height * s) / 2, art.width * s, art.height * s)
  } else {
    glow(x, 1120, 200, 380, '46,60,86', 0.85)
    musicBox(x, 735, 285, 0.95, 0.4)
    beetleKing(x, 1065, 270, 0.82, 0)
    planks(x, 0, 468, 1200, 162, '#a96c3b', 54, 23)
    cannon(x, 920, 548, 1.3, 0, -0.55)
    squirrel(x, 670, 570, 1.25, 0.5)
    chestnut(x, 1125, 560, 30)
    dust(x, 1200, 630, 2, 40)
  }
  rrect(x, 40, 120, 520, 340, 40)
  x.fillStyle = 'rgba(255,244,223,.96)'
  x.fill()
  x.lineWidth = 10
  x.strokeStyle = C.brass
  x.stroke()
  gear(x, 300, 122, 46, 0.2)
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillStyle = C.lacquer
  x.font = "800 74px 'Baloo 2'"
  x.fillText('ĐẠI BÁC', 300, 224)
  x.fillText('HẠT DẺ', 300, 308)
  block(x, 80, 360, 440, 58, 29, '#f07c29', 3)
  x.fillStyle = '#fff'
  x.font = "800 29px 'Baloo 2'"
  x.fillText('Timber Rush: Cannon Wars', 300, 391)
}
