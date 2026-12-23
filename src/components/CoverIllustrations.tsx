/** @jsxImportSource preact */
import { PlayerFace } from './PlayerFace.tsx'

// At cover size the extra rim and bevel sit less than one pixel from the
// case and face. Print the other layers straight from the chapter drawing.
const watchLayers = ['Lugs','Ends','Keys','Outline','BezelEdge','Face','Notch','Display']

export function CoverIllustrations() {
  return (
    <>
      <PlayerFace outline/>
      <svg class="phoebe-outline" viewBox="-18 -24.3 36 48.6" aria-hidden="true"
        fill="none" stroke="#282828" stroke-width=".13" stroke-linejoin="round">
        {watchLayers.map(layer => <use href={'/src/components/Phoebe.svg#' + layer}/>)}
      </svg>
    </>
  )
}
