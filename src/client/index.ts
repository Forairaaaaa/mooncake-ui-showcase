import { chapters } from './chapters'
import { deck } from './deck'
import { attachDevice } from './tab5'
import { attachHandheld } from './handheld'

const games = deck()
let cleanup = () => {}
chapters(page => {
  cleanup()
  games.visit(page.id === 'cover')
  const device = page.querySelector<HTMLElement>('.device')
  cleanup = device ? (device.dataset.kind ? attachHandheld(device) : attachDevice(device)) : () => {}
}, games.resetInput)
