import { reduced } from '../motion/preferences'
import { loading } from './loading'
import { frameW, frameH, columns, rows, clock, info } from './monica.json'

const last = columns * rows - 1
const weekdays = ['Sun', 'Mon', 'Tues', 'Wed', 'Thur', 'Fri', 'Sat']
const two = (n: number) => String(n).padStart(2, '0')
type Font = {line: number, glyphs: Record<string, number[]>}

export function attachMonica(device: HTMLElement) {
  const button = device.querySelector<HTMLButtonElement>('.wreath')!
  const canvas = button.querySelector('canvas')!
  const ctx = canvas.getContext('2d', {alpha:false})!
  const description = device.querySelector<HTMLElement>('.sr')!
  const status = device.querySelector<HTMLElement>('.load-status')!
  const retry = status.querySelector('button')!
  const message = status.querySelector('span')!
  const events = new AbortController()
  const {signal} = events
  let sheet: HTMLImageElement | undefined
  let cancelLoading: () => void
  let frame = last, animation = 0, minute = 0
  let time = '', date = ''

  // The strip below the animation contains the watch's two Open Sans bitmap fonts.
  function line(text: string, font: Font, y: number, maxWidth: number) {
    let width = 0
    for (const ch of text) width += font.glyphs[ch][1]
    // Leave the inner leaves clear even on a long date such as 12/31 Thur.
    const scale = Math.min(1, maxWidth / width)
    ctx.save()
    ctx.translate(canvas.width / 2, y)
    ctx.scale(scale, scale)
    let x = -width / 2
    for (const ch of text) {
      const [source, advance] = font.glyphs[ch]
      ctx.drawImage(sheet!, source, rows * frameH, advance + 8, font.line,
        x - 4, -font.line / 2, advance + 8, font.line)
      x += advance
    }
    ctx.restore()
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(sheet!, frame % columns * frameW, Math.floor(frame / columns) * frameH,
      frameW, frameH, (canvas.width - frameW) / 2, (canvas.height - frameH) / 2, frameW, frameH)
    const middle = canvas.height / 2
    line(time, clock, middle - 28, 206)
    line('~~~~~~~~~~~~~~~~', info, middle + 12, 204)
    line(date + '  2333 steps', info, middle + 35, 196)
  }

  function updateClock() {
    const now = new Date()
    time = two(now.getHours()) + ':' + two(now.getMinutes())
    date = (now.getMonth() + 1) + '/' + now.getDate() + ' ' + weekdays[now.getDay()] + '.'
    description.ariaLabel = time + ', ' + date + ' 2,333 sample steps.'
    draw()
    minute = window.setTimeout(updateClock, 60000 - now.getTime() % 60000)
  }

  // Like the original face, play once on wake or tap and rest on the final frame.
  function play() {
    if (animation || button.disabled || document.hidden) return
    const start = performance.now()
    function tick() {
      const next = Math.min(last, Math.floor((performance.now() - start) / 37))
      if (next !== frame) {
        frame = next
        draw()
      }
      animation = next < last ? requestAnimationFrame(tick) : 0
    }
    tick()
  }

  function wake() {
    clearTimeout(minute)
    cancelAnimationFrame(animation)
    animation = 0
    if (document.hidden || button.disabled) return
    frame = reduced.matches ? last : 0
    updateClock()
    if (!reduced.matches) play()
  }

  async function load() {
    const image = sheet = new Image()
    message.textContent = 'Loading…'
    status.hidden = false
    retry.hidden = true
    function fail() {
      if (sheet !== image) return
      cancelLoading()
      sheet = undefined
      message.textContent = 'Couldn’t load the watch face.'
      retry.hidden = false
    }
    cancelLoading = loading(status, fail)
    image.src = device.dataset.src!
    try { await image.decode() } catch { return fail() }
    if (sheet !== image) return
    cancelLoading()
    status.hidden = true
    button.disabled = false
    device.dataset.ready = ''
    wake()
  }

  button.addEventListener('click', play, {signal})
  document.addEventListener('visibilitychange', wake, {signal})
  reduced.addEventListener('change', wake, {signal})
  retry.addEventListener('click', load, {signal})
  void load()
  return () => {
    events.abort()
    cancelLoading()
    sheet = undefined
    clearTimeout(minute)
    cancelAnimationFrame(animation)
    status.hidden = retry.hidden = button.disabled = true
    delete device.dataset.ready
    ctx.clearRect(0, 0, canvas.width, canvas.height)
  }
}
