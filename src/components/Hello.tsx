/** @jsxImportSource preact */
import { BilibiliIcon, GitHubIcon } from './SocialIcons.tsx'

export function Hello({paper}: {paper: string}) {
  return (
    <section id="hello" data-title="Hello" tabIndex={-1} aria-labelledby="hello-title" style={{'--paper':paper}}>
      <div class="spread">
        <h2 class="display" id="hello-title" data-layer="title"><span>Hello</span></h2>
        <div class="profile">
          <div class="portrait" data-layer="panel">
            <img src="/src/components/avatar.jpg" width="886" height="886" alt="" loading="lazy"/>
          </div>
          <p><span>Forairaaaaa</span></p>
          <a class="profile-github" href="https://github.com/Forairaaaaa" target="_blank" rel="noopener noreferrer">
            <GitHubIcon/><span>GitHub</span>
          </a>
          <a class="profile-bilibili" href="https://space.bilibili.com/35053144" target="_blank" rel="noopener noreferrer">
            <BilibiliIcon/><span>BiliBili</span>
          </a>
        </div>
      </div>
    </section>
  )
}
