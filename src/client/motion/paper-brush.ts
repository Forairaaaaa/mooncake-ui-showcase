import { Spring } from './float'

// Cover and Hello share the same pointer response. Coordinates are in em,
// independent of the type size or the scroll position of the sheet.
export interface PrintedPiece {
  node: HTMLElement | SVGSVGElement
  y: number
  left?: number
  edge: number
  height?: number
  push: Spring
  turn: Spring
}

export function paperBrush() {
  let cursor: {x:number, y:number, trail:Spring} | undefined
  let pull = 0
  return {
    point(x: number, y: number) {
      cursor = {x,y,trail:cursor?.trail ?? new Spring(y)}
    },
    leave() { cursor = undefined },
    advance(dt: number) {
      pull = cursor ? Math.tanh((cursor.y - cursor.trail.advance(dt,cursor.y,12)) / 4) : 0
    },
    bend({y,left = 0,edge,height = 0,push,turn}: PrintedPiece, dt: number) {
      const d = cursor ? (y - cursor.y) / (4.4 + height*.35) : 0
      const near = cursor ? Math.max(0, Math.min(1, 1 - (cursor.x - edge) / 5,
        .42 + (cursor.x - left) / (edge - left))) : 0
      const force = .44 * near * Math.exp(-d*d)
      const dx = push.advance(dt,force * (3.4*d*d - 3 - 4.6*pull*d),cursor ? 13 : 9)
      const angle = turn.advance(dt,force * (d*.046 + pull*.032),12)
      return {dx,angle}
    },
  }
}
