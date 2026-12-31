import { createRoot } from 'react-dom/client'
import './fonts.css'
import './index.css'
import { App } from './App.tsx'
import { initAudio } from './audio.ts'
import { tableTexture } from './art/scenes.ts'

initAudio()

// The carpenter table only shows around the framed game on wide screens.
const wide = matchMedia('(min-aspect-ratio: 1/1)')
const dressTable = () => {
  if (!wide.matches || document.body.style.backgroundImage) return
  document.body.style.backgroundImage = `url(${tableTexture(1600, 1000)})`
}
wide.addEventListener('change', dressTable)
dressTable()

createRoot(document.getElementById('root')!).render(<App />)
