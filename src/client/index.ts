import { activateFigures } from './figures'
import { readScenes } from './scenes'
import { chapters } from './navigation/chapters'
import { idle } from './motion/idle'
import { sceneTransition } from './motion/transition'
import { deck } from './runtime/deck'
import { attachDevice } from './runtime/tab5'
import { attachHandheld } from './runtime/handheld'

const main = document.querySelector('main')!
const scenes = readScenes(main)
const cover = scenes[0]
const games = deck(cover.panel, main.dataset.games!)
activateFigures()

chapters(main, scenes, {
  transition: sceneTransition,
  resetInput: games.resetInput,
  mount(scene, resume) {
    scene.panel.setAttribute('data-started', '')
    if (scene === cover) games.visit(true, resume)
    const device = scene.panel.querySelector<HTMLElement>('.device')
    // Leave the cover free of device downloads. In a story, warm only the
    // neighbouring stills so even an immediate page change has a first frame.
    if (device) {
      for (const i of [scene.index - 1, scene.index, scene.index + 1]) {
        const poster = scenes[i]?.panel.querySelector<HTMLImageElement>('.first-frame')
        if (poster) poster.loading = 'eager'
      }
    }
    const attach = device?.dataset.kind ? attachHandheld : attachDevice
    const dispose = device && attach(device)
    return () => {
      scene.panel.removeAttribute('data-started')
      dispose?.()
      if (scene === cover) games.visit(false, false)
    }
  },
})
scenes.forEach(idle)
