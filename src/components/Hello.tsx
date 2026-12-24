/** @jsxImportSource preact */
import { readFileSync } from 'node:fs'
import { imageSize } from 'image-size'
import type { ComponentChildren } from 'preact'
import { BilibiliIcon, GitHubIcon } from './SocialIcons.tsx'

// Read the same JSON array as the project viewer, without executing its script.
interface ProjectData {
  name: string
  copy: string
  views: Record<string, {svg: string}>
}
const source = readFileSync('drafts/hello/projects.js', 'utf8')
const catalogue: ProjectData[] = JSON.parse(source.replace(/^const projects\s*=\s*/, ''))

// Lead with the four featured projects. E-pico and Lucy trade places.
const plates = [
  ['Chappie-Core','Axonometric'], ['Monica','Axonometric'], ['Rachel','Axonometric'], ['Phoebe','Front'],
  ['Rebecca','Axonometric'], ['Regina','Axonometric'], ['E-pico','Axonometric'], ['Chappie-II','Axonometric'],
  ['A-Pocket','Axonometric'], ['Peak-T2','Axonometric'], ['E-LCD2','Axonometric'], ['Lucy','Window'],
  ['Ruby-Robot-Dog','Axonometric'],
] as const

// Only these two entries have a different focus on the closing page.
const descriptions: Record<string, string> = {
  Monica: 'Monica is an ESP32-S3 watch with a 1.8-inch, 368 × 448 AMOLED display and a 400 mAh battery. The BMI270 motion sensor counts steps and wakes the display when you raise your wrist. A BMM150 magnetometer supplies the compass heading. The board also has a real-time clock, a barometer and a microSD slot.',
  Lucy: 'Lucy is a serial monitor for Windows built with WinUI 3. The C# application uses the MVVM pattern. The title bar, control panel and receive panel share a single view model. A separate service handles serial port I/O.',
}

const projects = plates.map(([id,view]) => {
  const entry = catalogue.find(project => project.name === id)!
  const name = id === 'Ruby-Robot-Dog' ? 'Ruby' : id
  const copy = descriptions[id] ?? entry.copy
  const file = 'drafts/hello/' + entry.views[view].svg
  const {width, height} = imageSize(readFileSync(file))
  return {name, copy, file, width, height}
})

function Project({name, copy, file, width, height}: typeof projects[number]) {
  return (
    <li data-project={name}>
      <span class="drawing">
        <img loading="lazy" src={'/' + file} width={width} height={height} alt=""/>
      </span>
      <p><em>{name}</em>{copy.slice(name.length)}</p>
    </li>
  )
}

const arrows = {
  portrait: 'M2 21Q14 18 21 6M11 6L22 5 22 16',
  name: 'M2 2C17 4 21 14 10 25M10 17L9 26 18 25',
  github: 'M2 20Q8 10 21 6M12 4L22 5 21 15',
  bilibili: 'M3 4Q8 15 19 21M9 21L20 22 19 12',
}

function Note({to,children}: {to:keyof typeof arrows,children:ComponentChildren}) {
  return (
    <small class={to+'-note'}>
      {children}
      <svg viewBox="0 0 24 28" fill="none" stroke="currentColor" stroke-width="1.9"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d={arrows[to]}/>
      </svg>
    </small>
  )
}

export function Hello({paper}: {paper: string}) {
  return (
    <section id="hello" data-title="Hello" data-scroll-page tabIndex={-1} aria-labelledby="hello-title" style={{'--paper':paper}}>
      <div class="spread">
        <h2 class="display" id="hello-title" data-layer="title"><span>Hello</span></h2>
        <div class="profile">
          <div class="portrait" data-layer="panel">
            <div class="portrait-mark">
              <img src="/src/components/avatar.jpg" width="886" height="886" alt="Hitori Gotoh from Bocchi the Rock!" loading="lazy"/>
              <Note to="portrait">
                This is my drawing of <a href="https://bocchi.rocks/tv/character/hitori.html"
                  target="_blank" rel="noopener noreferrer">Bocchi</a>.
              </Note>
            </div>
          </div>
          <button type="button" class="byline" aria-label="Forairaaaaa, move portrait" disabled>
            <span class="profile-mark">
              <Note to="name">This is my name.</Note>
              <span class="signature">Forairaaaaa</span>
            </span>
          </button>
          <div class="social profile-github">
            <div class="profile-mark">
              <a class="profile-label" href="https://github.com/Forairaaaaa" target="_blank" rel="noopener noreferrer">
                <GitHubIcon/><span>GitHub</span>
              </a>
              <Note to="github">This is my GitHub.</Note>
            </div>
          </div>
          <div class="social profile-bilibili">
            <div class="profile-mark">
              <Note to="bilibili">This is my BiliBili.</Note>
              <a class="profile-label" href="https://space.bilibili.com/35053144" target="_blank" rel="noopener noreferrer">
                <BilibiliIcon/><span>BiliBili</span>
              </a>
            </div>
          </div>
        </div>
        <p class="bio">I’m a <em>gamer.</em> I play a lot of games. All kinds of games. Sometimes I even finish one.</p>
        <ol class="project-stream" aria-label="Projects">
          {projects.map(project => <Project {...project}/>)}
        </ol>
      </div>
    </section>
  )
}
