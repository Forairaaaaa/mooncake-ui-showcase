/** @jsxImportSource preact */

// The case drawing uses millimetres, centred at the origin. The hit areas
// extend on both sides of each narrow button without changing the drawing.
const controls = [
  ['back',-8.468,2,'Back or home','a Escape'],
  ['up',-8.468,-1,'Up','w ArrowUp'],
  ['ok',.032,0,'OK','d Enter'],
  ['down',8.532,1,'Down','s ArrowDown'],
] as const

export function Phoebe() {
  return (
    <>
      <img class="phoebe-frame" src="/src/components/Phoebe.svg" alt="" draggable={false}/>
      <canvas width="144" height="168" tabIndex={0} data-drag=""
        aria-label="Phoebe. Use Up and Down to move, Enter to select and Escape to go back."/>
      <div class="phoebe-controls" inert role="group" aria-label="Watch controls">
        {controls.map(([name,z,action,label,keys]) =>
          <button class={'phoebe-'+name} data-action={action} style={{top:(z/48.6+.5)*100+'%'}}
            aria-label={label} aria-keyshortcuts={keys} title={label}/>
        )}
      </div>
    </>
  )
}
