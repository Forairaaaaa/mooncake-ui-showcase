import { activateFigures } from './figures'
import { readScenes } from './scenes'
import { chapters } from './navigation/chapters'
import { idle } from './motion/idle'
import { sceneTransition } from './motion/transition'
import { deck } from './runtime/deck'
import { attachDevice } from './runtime/tab5'
import { attachHandheld } from './runtime/handheld'
import { attachMonica } from './runtime/monica'

const main = document.querySelector('main')!
function alignInk() {
  main.style.setProperty('--pixel',1/devicePixelRatio+'px')
}
alignInk()
window.addEventListener('resize',alignInk)
const scenes = readScenes(main)
const decks = scenes.map(scene => {
  const root = scene.root.querySelector<HTMLElement>('.deck')
  return root && deck(root, main.dataset.games!)
})
activateFigures()

chapters(main, scenes, {
  transition: sceneTransition,
  resetInput: () => decks.forEach(games => games?.resetInput()),
  mount(scene, resume) {
    scene.panel.setAttribute('data-started', '')
    const games = decks[scene.index]
    games?.visit(true, resume)
    const device = scene.panel.querySelector<HTMLElement>('.device')
    // Leave the cover free of device downloads. In a story, warm only the
    // neighbouring stills so even an immediate page change has a first frame.
    if (device) {
      for (const i of [scene.index - 1, scene.index, scene.index + 1]) {
        const poster = scenes[i]?.panel.querySelector<HTMLImageElement>('.first-frame')
        if (poster) poster.loading = 'eager'
      }
    }
    const attach = device?.dataset.kind === 'monica' ? attachMonica
      : device?.dataset.kind ? attachHandheld : attachDevice
    const dispose = device && attach(device)
    return () => {
      scene.panel.removeAttribute('data-started')
      dispose?.()
      games?.visit(false, false)
    }
  },
})
scenes.forEach(idle)
