import React, { useRef, useState } from 'react'
import { CopyButton } from './controls.jsx'
import { Setup } from './Setup.jsx'
import mobileFilm from '../../examples/follow-the-moon/mobile.mp4'
import film from '../../examples/follow-the-moon/film.mp4'
import chart from '../../examples/follow-the-moon/chart.jpg'
import plan from '../../examples/follow-the-moon/plan.jpg'
import wide from '../../examples/follow-the-moon/wide.jpg'
import feedback from '../../examples/follow-the-moon/feedback.jpg'
import closeup from '../../examples/follow-the-moon/poster.jpg'

const scenes = [
  { image: chart, zh: '星圖', en: 'Chart' },
  { image: plan, zh: '選案', en: 'Plan' },
  { image: wide, zh: '全景', en: 'Wide' },
  { image: feedback, zh: '註記', en: 'Note' },
  { image: closeup, zh: '跟拍', en: 'Track' },
]

const copy = {
  zh: {
    workflow: '範例',
    steps: [
      ['補拍清單', '只要提供現有素材，Agent 就能比對每個功能的操作和結果，列出還缺哪些鏡頭，並依重要性排序。你可以先拿清單，補齊素材再開始製片。'],
      ['分鏡企劃', '在 plan.html 比較開場、鏡頭順序與聲音安排。點選範例中的分鏡，查看 Agent 如何把星圖從全景改剪成月球跟拍。'],
      ['成片與審片頁', '完整製作會交付影片和 review.html。試著在畫面上暫停，留下修改意見，再把附有時間碼的留言複製給 Agent。'],
    ],
    sample: '補拍清單範例 · 跟著月亮走',
    shots: [
      ['已有', '星圖截圖與月球軌道'],
      ['優先補拍', '錄下全景，讓觀眾看清月球從木星後方繞出'],
      ['接著補拍', '從相同位置改用近景跟拍月球，比較修改效果'],
    ],
    scenes: '查看分鏡範例', note: '試寫審片意見', example: '從這裡開始跟拍月球。', feedback: '複製回饋', top: '回到頂端',
  },
  en: {
    workflow: 'What Texere delivers',
    steps: [
      ['Shot list', 'Your agent matches each feature to the footage showing the action and its result. Ask for a prioritized list of missing shots before committing to a full edit.'],
      ['Storyboard', 'Compare openings, shots and audio cues in plan.html. Select a frame in this sample to see how a wide view becomes a tracking shot after a review note.'],
      ['Film and review page', 'A full production includes the film and review.html. Try pausing on a frame and copying a timestamped note back to your agent.'],
    ],
    sample: 'Sample shot list · Follow the Moon',
    shots: [
      ['Available', 'A star chart showing the orbit of the moon'],
      ['Capture first', 'Show the moon emerging from behind Jupiter in a wide shot'],
      ['Then capture', 'Track the moon from the same starting point for comparison'],
    ],
    scenes: 'Preview storyboard', note: 'Try a review note', example: 'Follow the moon from here.', feedback: 'Copy feedback', top: 'Back to top',
  },
}

function Arrow({ direction = 'right' }) {
  return <svg className={direction} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M3 12h17M13 5l7 7-7 7"/>
  </svg>
}

function Storyboard({ language, t }) {
  const [scene, setScene] = useState(scenes[1])
  return <>
    <img width="1920" height="1080" src={scene.image} alt={scene[language]}/>
    <div className="frames" role="group" aria-label={t.scenes}>
      {scenes.map(item => <button key={item.image} aria-pressed={item === scene}
        onClick={() => setScene(item)}>
        <img width="1920" height="1080" src={item.image} alt=""/>
        {item[language]}
      </button>)}
    </div>
  </>
}

function Workflow({ language, t }) {
  const [step, setStep] = useState(0)
  const [note, setNote] = useState('')
  const [stamp, setStamp] = useState(29.6)
  const review = useRef(null)
  const time = '0:' + stamp.toFixed(2).padStart(5, '0')
  return <section id="workflow" className="block">
    <h2>{t.workflow}</h2>
    <div className="workflow">
      <div className="steps">
        {t.steps.map(([name, body], i) => <div key={i}>
          <h3><button aria-expanded={i === step} aria-controls={'step-' + i} onClick={() => setStep(i)}>
            {name}<Arrow/>
          </button></h3>
          <p id={'step-' + i} hidden={i !== step}>{body}</p>
        </div>)}
      </div>
      <div className="example">
        {step === 0 && <div className="shot-list">
          <h3>{t.sample}</h3>
          <dl>{t.shots.map(([label, detail]) => <div key={label}>
            <dt>{label}</dt><dd>{detail}</dd>
          </div>)}</dl>
        </div>}
        {step === 1 && <Storyboard language={language} t={t}/>}
        {step === 2 && <>
          <video ref={review} playsInline controls poster={wide} preload="metadata"
            aria-label="Follow the Moon" onLoadedMetadata={e => { e.currentTarget.currentTime = stamp }}
            onTimeUpdate={e => { if (!note) setStamp(e.currentTarget.currentTime) }}>
            <source media="(max-width: 640px)" src={mobileFilm} type="video/mp4"/>
            <source src={film} type="video/mp4"/>
          </video>
          <div className="note">
            <time>{time}</time>
            <input value={note} aria-label={t.note} placeholder={t.example}
              onFocus={() => review.current.pause()} onChange={e => {
                if (!note || !e.target.value) setStamp(review.current.currentTime)
                setNote(e.target.value)
              }}/>
            <CopyButton label={t.feedback} value={note.trim() && 'Follow the Moon / ' + time + '  ' + note.trim()}/>
          </div>
        </>}
      </div>
    </div>
  </section>
}

export function Explore({ language }) {
  const t = copy[language]
  return <>
    <Setup language={language}/>
    <Workflow language={language} t={t}/>
    <footer>
      <a href="https://www.npmjs.com/package/texere">npm <Arrow direction="external"/></a>
      <a href="https://github.com/leo2783/texere/blob/main/LICENSE">MIT <Arrow direction="external"/></a>
      <a href="#root">{t.top}<Arrow direction="up"/></a>
    </footer>
  </>
}
