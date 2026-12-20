/** @jsxImportSource preact */
import { demos } from '../catalog.ts'
import { Panel } from './Panel.tsx'

export function Monica({src}: {src: string}) {
  return (
    <Panel>
      <div class="device" data-kind="monica" data-src={src} role="group" aria-label={demos.monica.label}>
        <div class="shadow" aria-hidden="true"/>
        <div class="housing">
          <button class="wreath" type="button" aria-label="Replay Spring Wreath" disabled>
            <canvas width="368" height="448" aria-hidden="true"/>
          </button>
          <span class="sr" role="img" aria-label="Spring Wreath watch face"/>
          <div class="load-status" role="status" hidden>
            <span>Couldn’t load the watch face.</span>
            <button hidden type="button">Retry</button>
          </div>
        </div>
      </div>
    </Panel>
  )
}
