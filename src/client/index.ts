import { chapters } from './chapters'
import { deck } from './deck'
import { attachDevice } from './tab5'

const games = deck()
let cleanup = () => {}
chapters(page => {
  cleanup()
  games.visit(page.id === 'cover')
  const device = page.querySelector<HTMLElement>('.device')
  cleanup = device ? attachDevice(device) : () => {}
}, games.resetInput)
