import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/literata/latin-600.css'
import '@fontsource/literata/latin-600-italic.css'
import '@fontsource-variable/manrope'
import '@fontsource/noto-serif-tc/700.css'
import './style.css'
import './explore.css'
import { Labels, Icon, Install } from './controls.jsx'
import { Explore } from './Explore.jsx'
import logo from '../../skills/texere/assets/logo.svg'
import film from '../../examples/night-crossing/film.mp4'
import poster from './daylight.webp'
import layers from '../../examples/hear-every-layer/film.mp4'
import layersPoster from '../../examples/hear-every-layer/poster.jpg'

import moon from '../../examples/follow-the-moon/film.mp4'
import moonMobile from '../../examples/follow-the-moon/mobile.mp4'
import moonPoster from '../../examples/follow-the-moon/poster.jpg'

const repo = 'https://github.com/leo2783/texere'
const downloads = Number(import.meta.env.VITE_TEXERE_DOWNLOADS)
const films = [
  { version: '0.1.0', title: 'Night Crossing', duration: '0:22', src: film, poster, folder: 'night-crossing' },
  { version: '0.1.1', title: 'Hear Every Layer', duration: '1:00', src: layers, poster: layersPoster, folder: 'hear-every-layer' },
  { version: '0.2.0', title: 'Follow the Moon', duration: '1:00', src: moon, mobile: moonMobile, poster: moonPoster, folder: 'follow-the-moon' },
]

const labels = {
  en: {
    flow: 'Deliverables', install: 'Get started',
    lang: 'en', title: 'Agent skill for product launch films', docs: 'Docs', guide: '#quick-start',
    heading: <>An agent skill for<br/><em>launch films.</em></>,
    description: 'Turn screenshots or recordings into a launch film. Compare storyboards and mark edits on the video.',
    copy: 'Copy install command', copied: 'Copied', select: 'Copy the selected text',
    compare: 'Compare films by version', play: title => 'Play ' + title, error: 'Open the film on GitHub',
  },
  zh: {
    flow: '範例', install: '安裝與使用',
    lang: 'zh-Hant', title: '產品宣傳片製作 Skill', docs: '使用說明', guide: '/blob/main/README.zh-TW.md#快速開始',
    heading: <>用 Agent 製作<br/><em>產品宣傳片</em></>,
    description: ['把專案、截圖或錄影交給 Agent', '用 Texere 比較分鏡、製作宣傳片，', '再直接標記想修改的片段'],
    copy: '複製安裝指令', copied: '已複製', select: '請手動複製',
    compare: '比較版本示範影片', play: title => '播放《' + title + '》', error: '在 GitHub 開啟影片',
  },
}

function initialLanguage() {
  const query = new URLSearchParams(location.search).get('lang')
  if (query === 'zh' || query === 'en') return query
  try {
    const saved = localStorage.getItem('texere.language')
    if (saved === 'zh' || saved === 'en') return saved
  } catch { /* Storage can be disabled. */ }
  return navigator.language.startsWith('zh') ? 'zh' : 'en'
}

function Header({ language, changeLanguage, text }) {
  const other = language === 'zh' ? 'en' : 'zh'
  return <header>
    <div className="brand"><img width="44" height="44" src={logo} alt=""/>Texere</div>
    <nav>
      <a className="jump" href="#install">{text.install}</a>
      <a className="jump" href="#workflow">{text.flow}</a>
      <a href={repo + text.guide}>{text.docs}</a>
      {Number.isSafeInteger(downloads) && downloads >= 0 &&
        <span className="download-count" title={language === 'zh' ? 'npm 與 GitHub 套件總下載次數，含核心與案例庫' : 'npm and GitHub package downloads including core and case libraries'}>
          <Icon><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></Icon>
          {downloads.toLocaleString('en-US')}
        </span>}
      <a href={repo} aria-label="GitHub">
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 .7a11.6 11.6 0 0 0-3.7 22.6c.6.1.8-.3.8-.6v-2.3c-3.2.7-3.9-1.4-3.9-1.4-.5-1.4-1.3-1.7-1.3-1.7-1.1-.7.1-.7.1-.7 1.1.1 1.7 1.2 1.7 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.2-.1-.3-.5-1.5.2-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0C17.2 4.9 18.2 5.2 18.2 5.2c.7 1.6.3 2.8.2 3.1.7.9 1.2 1.9 1.2 3.2 0 4.5-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.6 11.6 0 0 0 12 .7Z"/>
        </svg>
        <span>GitHub</span>
      </a>
      <button lang={labels[other].lang} onClick={() => changeLanguage(other)}>
        <Icon><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20"/></Icon>
        {other === 'zh' ? '中文' : 'English'}
      </button>
    </nav>
  </header>
}

function Screening({ text, clip }) {
  const player = useRef(null)
  // Select once per film. A resize must not reset playback or flag a skipped source as broken.
  const [src] = useState(() => clip.mobile && matchMedia('(max-width: 640px)').matches ? clip.mobile : clip.src)
  const [started, setStarted] = useState(false)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  function play() {
    const video = player.current
    setPending(true)
    function begin() {
      if (video !== player.current) return
      video.play().then(() => setStarted(true)).catch(() => {
        // Let a blocked play request be retried immediately from the next gesture.
        video.dataset.direct = 'true'
      }).finally(() => setPending(false))
    }
    // Give Chromium a paint for the pressed state before cold media startup.
    // Keep synchronous play on browsers that require the original gesture.
    if (navigator.userActivation?.isActive && navigator.userAgentData?.brands?.some(b => b.brand === 'Chromium') && !video.dataset.direct) {
      requestAnimationFrame(() => setTimeout(begin, 0))
    } else begin()
  }

  return <section className="player" aria-label={clip.title}>
    <video ref={player} src={src} poster={clip.poster} aria-label={clip.title}
      playsInline preload="metadata" controls={started}
      onError={() => setFailed(true)} />
    {failed ? <a className="error" href={repo + '/blob/main/examples/' + clip.folder + '/film.mp4'}>{text.error}</a> :
      !started && <button className="play" disabled={pending} aria-busy={pending} onClick={play} aria-label={text.play(clip.title)}>
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4a1 1 0 0 1 1.5-.87l14 8a1 1 0 0 1 0 1.74l-14 8A1 1 0 0 1 6 20Z"/></svg>
      </button>}
    {!started && !failed && <span className="duration">{clip.duration}</span>}
  </section>
}

function FilmComparison({ text }) {
  const [selected, setSelected] = useState(() => {
    const version = new URLSearchParams(location.search).get('film')
    return films.find(item => item.version === version) ?? films.at(-1)
  })

  function choose(item) {
    if (selected === item) return
    const url = new URL(location.href)
    url.searchParams.set('film', item.version)
    history.replaceState(null, '', url)
    setSelected(item)
  }

  return <div id="films">
    <Screening key={selected.version} text={text} clip={selected}/>
    <div className="film-choices" role="group" aria-label={text.compare}>
      {films.map(item => <button key={item.version} aria-pressed={selected === item}
        onClick={() => choose(item)}>
        <span>{item.version}</span> {item.title}
      </button>)}
    </div>
  </div>
}

function App() {
  const [language, setLanguage] = useState(initialLanguage)
  const text = labels[language]
  useEffect(() => {
    // The browser may resolve a deep link before React mounts its target.
    const target = document.getElementById(location.hash.slice(1))
    target?.scrollIntoView()
  }, [])
  useLayoutEffect(() => {
    document.documentElement.lang = text.lang
    document.title = 'Texere — ' + text.title
    document.querySelector('meta[name=description]').content = text.title + ' · ' + (Array.isArray(text.description) ? text.description.join('') : text.description)
  }, [text])

  function changeLanguage(next) {
    setLanguage(next)
    const url = new URL(location.href)
    url.searchParams.set('lang', next)
    history.replaceState(null, '', url)
    try { localStorage.setItem('texere.language', next) } catch { /* The URL retains the choice. */ }
  }

  return <Labels.Provider value={text}>
    <link rel="icon" href={logo}/>
    <Header language={language} changeLanguage={changeLanguage} text={text}/>
    <main>
      <div className="desk">
        <div className="intro">
          <div className="release-note">Texere v0.2.1</div>
          <h1>{text.heading}</h1>
          <p>{Array.isArray(text.description) ? text.description.map(line => <span key={line}>{line}</span>) : text.description}</p>
          <div className="actions">
            <Install/>
            <a href="#install">{text.install}</a>
          </div>
        </div>
        <FilmComparison text={text}/>
      </div>
      <Explore language={language}/>
    </main>
  </Labels.Provider>
}

createRoot(document.getElementById('root')).render(<App/>)
