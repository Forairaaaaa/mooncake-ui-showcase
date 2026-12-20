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

// A held transition can show the device while navigation still owns input.
let leave = () => {}
chapters(main, scenes, {
  transition: sceneTransition,
  resetInput: games.resetInput,
  activate(scene, resume) {
    leave()
    games.visit(scene === cover, resume)
    const device = scene.panel.querySelector<HTMLElement>('.device')
    const attach = device?.dataset.kind ? attachHandheld : attachDevice
    const dispose = device && attach(device)
    const stopIdle = idle(scene.panel, device)
    leave = () => {
      stopIdle()
      dispose?.()
    }
  },
})
