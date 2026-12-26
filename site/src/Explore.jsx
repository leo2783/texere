import React, { useRef, useState } from 'react'
import { CopyButton } from './controls.jsx'
import { Setup } from './Setup.jsx'
import film from '../../examples/night-crossing/film.mp4'
import promptImage from '../../examples/night-crossing/f3.jpg'
import storyboard from '../../examples/night-crossing/f5.95.jpg'
import tunnel from '../../examples/night-crossing/f11.4.jpg'
import night from '../../examples/night-crossing/f13.3.jpg'
import send from '../../examples/night-crossing/f20.jpg'

const scenes = [
  { image: promptImage, zh: '素材', en: 'Assets' },
  { image: storyboard, zh: '轉場', en: 'Cut' },
  { image: tunnel, zh: '入隧道', en: 'Entry' },
  { image: night, zh: '出隧道', en: 'Exit' },
  { image: send, zh: '片尾', en: 'Close' },
]

const copy = {
  zh: {
    workflow: '範例',
    steps: [
      ['補拍清單', '只要提供現有素材，Agent 就能比對每個功能的操作和結果，列出還缺哪些鏡頭，並依重要性排序。你可以先拿清單，補齊素材再開始製片。'],
      ['分鏡企劃', '在 plan.html 比較開場、鏡頭順序與聲音安排。點選範例中的分鏡，查看 Agent 如何用三張插圖規劃日夜轉場。'],
      ['成片與審片頁', '完整製作會交付影片和 review.html。試著在畫面上暫停，留下修改意見，再把附有時間碼的留言複製給 Agent。'],
    ],
    sample: '補拍清單範例 · 網站換圖功能',
    shots: [
      ['已有', '替換前的網頁截圖和新的商品照'],
      ['優先補拍', '從選取商品照到按下「儲存」的操作'],
      ['接著補拍', '重新整理同一頁，確認新圖片已生效'],
    ],
    scenes: '查看分鏡範例', note: '試寫審片意見', example: '這個鏡頭多停留一秒。', feedback: '複製回饋', top: '回到頂端',
  },
  en: {
    workflow: 'What Texere delivers',
    steps: [
      ['Shot list', 'Your agent matches each feature to the footage showing the action and its result. Ask for a prioritized list of missing shots before committing to a full edit.'],
      ['Storyboard', 'Compare openings, shots and audio cues in plan.html. Select a frame in this sample to see how three illustrations become a transition from day to night.'],
      ['Film and review page', 'A full production includes the film and review.html. Try pausing on a frame and copying a timestamped note back to your agent.'],
    ],
    sample: 'Sample shot list · Replacing a website image',
    shots: [
      ['Available', 'The original web page and the new product photo'],
      ['Capture first', 'Record the photo selection through the click on Save'],
      ['Then capture', 'Refresh the same page to show the change persisted'],
    ],
    scenes: 'Preview storyboard', note: 'Try a review note', example: 'Hold this shot a little longer.', feedback: 'Copy feedback', top: 'Back to top',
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
  const [stamp, setStamp] = useState(11.4)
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
          <video ref={review} src={film} playsInline controls poster={tunnel} preload="metadata"
            aria-label="Night Crossing" onLoadedMetadata={e => { e.currentTarget.currentTime = stamp }}
            onTimeUpdate={e => { if (!note) setStamp(e.currentTarget.currentTime) }}/>
          <div className="note">
            <time>{time}</time>
            <input value={note} aria-label={t.note} placeholder={t.example}
              onFocus={() => review.current.pause()} onChange={e => {
                if (!note || !e.target.value) setStamp(review.current.currentTime)
                setNote(e.target.value)
              }}/>
            <CopyButton label={t.feedback} value={note.trim() && 'Night Crossing / ' + time + '  ' + note.trim()}/>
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
