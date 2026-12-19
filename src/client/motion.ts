import { gsap } from 'gsap'

export const reduced = matchMedia('(prefers-reduced-motion: reduce)')
type Timeline = gsap.core.Timeline

function coverExit(track: Timeline, page: HTMLElement) {
  track.to(page.querySelector('.deck'), {
    opacity:0, y:-18, scale:.96, duration:.23, ease:'power1.out',
  },0)
  track.to(page.querySelectorAll('h1 span'), {
    opacity:0, yPercent:-11, duration:.68, stagger:.055, ease:'power1.inOut',
  },0)
}

function storyExit(track: Timeline, page: HTMLElement) {
  const device = page.querySelector('.device')
  if (device) track.to(device,{opacity:0,duration:.24},0)
  const text = page.querySelectorAll('.display,article')
  if (text.length) track.to(text,{opacity:0,y:-18,duration:.5},0)
}

function storyEntrance(track: Timeline, page: HTMLElement) {
  const device = page.querySelector('.device')
  const intro = page.querySelectorAll('.display span, h2 span, article > p:first-of-type')
  const rest = page.querySelectorAll('article > :not(h2, p:first-of-type)')
  if (device) track.fromTo(device,{opacity:0},{opacity:1,duration:.34},.39)
  if (intro.length) track.fromTo(intro, {
    yPercent:85, clipPath:'inset(0% 0% 100% 0%)',
  }, {
    yPercent:0, clipPath:'inset(0% 0% 0% 0%)',
    stagger:.06, duration:.31, ease:'power2.out',
  },.54)
  if (rest.length) track.fromTo(rest,{opacity:0},{opacity:1,duration:.20},.80)
}

export function reveal(low: HTMLElement, high: HTMLElement, count: HTMLElement) {
  let track!: Timeline
  const disc = {size:0}
  const context = gsap.context(() => {
    track = gsap.timeline({paused:true, defaults:{ease:'power1.inOut'}})
    track.to(disc,{size:1,duration:.12,ease:'none'},0)
      .to(disc,{size:2,duration:.73},.12)
      .to({}, {duration:1}, 0)
    if (low.id === 'cover') coverExit(track,low)
    else storyExit(track,low)
    storyEntrance(track,high)
  })
  high.style.zIndex = '2'
  let center = '', radius = 0, last = -1
  function measure() {
    const box = count.getBoundingClientRect()
    const x = box.x + box.width/2, y = box.y + box.height/2
    center = 'px at ' + x + 'px ' + y + 'px)'
    radius = Math.hypot(Math.max(x,innerWidth-x), Math.max(y,innerHeight-y)) + 2
    last = -1
  }
  measure()
  return {
    measure,
    draw(position: number) {
      track.progress(position, true)
      if (last === disc.size) return
      last = disc.size
      const r = last < 1 ? last * 50 : 50 + (radius - 50) * (last - 1)
      high.style.clipPath = 'circle(' + r + center
    },
    reset() {
      context.revert()
      high.style.clipPath = high.style.zIndex = ''
    },
  }
}
