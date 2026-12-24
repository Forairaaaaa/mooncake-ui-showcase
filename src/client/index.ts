import { activateFigures } from './figures'
import { readScenes } from './scenes'
import { chapters } from './navigation/chapters'
import { idle } from './motion/idle'
import { printInk } from './motion/print-ink'
import { sceneTransition } from './motion/transition'
import { gamePlayer } from './runtime/deck'
import { attachDevice } from './runtime/tab5'
import { attachHandheld } from './runtime/handheld'

const main = document.querySelector('main')!
function alignInk() {
  main.style.setProperty('--pixel',1/devicePixelRatio+'px')
}
alignInk()
window.addEventListener('resize',alignInk)
const scenes = readScenes(main)
const players = scenes.map(scene => {
  const root = scene.root.querySelector<HTMLElement>('.deck, .cover-game')
  return root && gamePlayer(root, main.dataset.games!)
})
activateFigures()

chapters(main, scenes, {
  transition: sceneTransition,
  resetInput: () => players.forEach(games => games?.resetInput()),
  mount(scene, resume) {
    scene.panel.setAttribute('data-started', '')
    const games = players[scene.index]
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
    const attach = device?.dataset.kind ? attachHandheld : attachDevice
    const dispose = device && attach(device)
    return () => {
      scene.panel.removeAttribute('data-started')
      dispose?.()
      games?.visit(false, false)
    }
  },
})
scenes.forEach(idle)
printInk(main)

// Keep text measurement out of the navigation bundle and off portrait covers.
const stream = main.querySelector<HTMLElement>('.cover-stream')!
// Only the initial landscape cover gets a reveal. Toggling display on
// rotation would otherwise replay the CSS animation on its own.
if (stream.closest('[data-entry]') && stream.offsetWidth) {
  stream.dataset.enter = ''
  const finish = () => { delete stream.dataset.enter }
  stream.addEventListener('animationend',finish,{once:true})
  stream.addEventListener('animationcancel',finish,{once:true})
}
new IntersectionObserver(([entry], observer) => {
  if (!entry.isIntersecting) return
  observer.disconnect()
  import('./motion/cover-stream')
    .then(({coverStream}) => coverStream(stream))
    .catch(() => { stream.style.opacity = '1' }) // Leave the printed summaries in place.
}).observe(stream)

// The closing sheet remains readable while its line motion loads.
new IntersectionObserver(([entry], observer) => {
  if (!entry.isIntersecting) return
  observer.disconnect()
  import('./motion/hello-stream')
    .then(({helloStream}) => helloStream(entry.target as HTMLElement))
    .catch(() => { /* Keep the printed layout. */ })
}).observe(main.querySelector('#hello')!)
