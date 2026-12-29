import React, { useState } from 'react'
import { CopyButton, Icon, Install } from './controls.jsx'

const references = __TEXERE_REFERENCES__
// The catalog is static. Reuse the same option elements while editing a draft or changing language.
const collections = Object.fromEntries(['all','anthropic','openai'].map(brand => {
  const visible = references.filter(r => brand === 'all' || (r.source === 'Anthropic' ? 'anthropic' : 'openai') === brand)
  const options = Object.entries(Object.groupBy(visible, ref => ref.source)).map(([source, films]) =>
    <optgroup key={source} label={source}>
      {films.map(({id, title}) => <option key={id} lang="en" value={id}>{title}</option>)}
    </optgroup>)
  return [brand, {visible, options}]
}))
const agents = {
  codex: { name: 'Codex', command: '$texere' },
  claude: { name: 'Claude Code', command: '/texere' },
}

const labels = {
  zh: {
    start: '安裝與使用',
    install: '在終端機安裝',
    choose: <>Agent 和影片品牌可自由搭配。<br/>請使用 <span style={{whiteSpace:'nowrap'}}>Node.js 24.22.3</span> 以上版本。</>,
    agent: '選擇 Agent',
    task: '選擇任務',
    examples: {
      film: ['製作宣傳片', '用這張星圖做一支 20 秒的宣傳片。先讓我看全景與跟拍月球兩種開場，再依我的選擇剪輯。'],
      plan: ['規劃分鏡', '用同一段操作錄影設計兩版分鏡。一版先展示結果，另一版從操作開始。把兩版放在同一頁讓我比較。'],
      gaps: ['檢查素材', '檢查這個專案的截圖和錄影，列出還看不出操作結果的功能，按優先順序整理補拍清單。'],
    },
    message: '編輯給 Agent 的訊息', reset: '還原範例', copy: '複製訊息',
    reference: '參考案例', automatic: '由 Texere 選擇', original: '觀看原片',
    info: () => '選一支影片，讓 Agent 參考它的構圖與節奏來規劃分鏡或列出補拍清單。',
    missing: ref => '對照內建案例《' + ref.title + '》，指出哪些鏡頭需要補拍。',
    use: ref => '請參考內建案例《' + ref.title + '》的構圖與節奏，依本專案素材調整。',
  },
  en: {
    start: 'Get started',
    install: 'Install in your terminal',
    choose: 'Both film collections work with any supported agent. Use Node.js 24.22.3 or later.',
    agent: 'Choose an agent',
    chat: name => 'Ask ' + name,
    guide: 'Open your project, edit the request below and paste it into your agent’s chat.',
    task: 'Choose a task',
    examples: {
      film: ['Make a film', 'Make a 20-second launch film from this star chart. Show me a wide view and a shot tracking the moon before I choose the opening.'],
      plan: ['Storyboard', 'Storyboard two openings from the same recording. Start one with the result and the other with the action. Put them side by side for comparison.'],
      gaps: ['Check footage', 'Review the screenshots and recordings in this project. Which features lack a visible result? Give me a prioritized list of shots to capture.'],
    },
    message: 'Edit your message', reset: 'Reset example', copy: 'Copy message',
    reference: 'Reference', automatic: 'Let Texere choose', original: 'Watch original',
    info: () => 'Choose one to guide how your agent frames and paces the storyboard with your own footage.',
    missing: ref => 'Compare with the built-in study “' + ref.title + '” to identify missing shots.',
    use: ref => 'Use the built-in reference “' + ref.title + '” to adapt framing and pacing to this project’s assets.',
  },
}

function Composer({ agent, language, t, task, setTask, reference, setReferenceId }) {
  const [drafts, setDrafts] = useState({})
  const key = language + ':' + task
  const original = t.examples[task][1]
  const draft = drafts[key] ?? original
  const applyReference = task === 'gaps' ? t.missing : t.use
  const extra = reference ? applyReference(reference) : ''
  const message = [[agent.command,draft.trim()].filter(Boolean).join(' '), extra].filter(Boolean).join('\n')

  return <div className="chat">
    <div className="choices" role="group" aria-label={t.task}>
      {Object.entries(t.examples).map(([value, [name]]) =>
        <button key={value} aria-pressed={task === value} onClick={() => setTask(value)}>{name}</button>)}
    </div>
    <div className="composer">
      <div className="agent-line">
        <Icon><path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 3v-3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/></Icon>
        <code>{agent.command || 'Texere'}</code>
      </div>
      <textarea aria-label={t.message} rows="4" value={draft} placeholder={t.message}
        onChange={e => setDrafts({ ...drafts, [key]: e.target.value })}/>
      {extra && <p className="reference-message">{extra}</p>}
      <div className="tools">
        <button className="reset" aria-label={t.reset} title={t.reset} disabled={draft === original && !extra}
          onClick={() => {
            setDrafts({ ...drafts, [key]: original })
            if (extra) setReferenceId('')
          }}><Icon><path d="M3 4v6h6M3.5 10a9 9 0 1 1 .9 7"/></Icon></button>
        <CopyButton label={t.copy} value={draft.trim() ? message : ''}/>
      </div>
    </div>
  </div>
}

export function Setup({ language }) {
  const [agent, setAgent] = useState('codex')
  const [brand,setBrand] = useState('all')
  const zh = language === 'zh'
  const { visible, options } = collections[brand]
  const t = labels[language]
  const [task, setTask] = useState('film')
  const [referenceId, setReferenceId] = useState('')
  const target = agents[agent]?.name ?? (agent === 'all' ? (zh ? '偵測到的 Agent' : 'detected agents') : './skills')
  const collection = {all:'Anthropic + OpenAI',anthropic:'Anthropic',openai:'OpenAI'}[brand]
  const reference = references.find(ref => ref.id === referenceId)

  return <section id="install" className="block">
    <h2>{t.start}</h2>
    <div className="setup">
      <div>
        <h3>{t.install}</h3>
        <p>{t.choose}</p>
        <div className="choices" role="group" aria-label={t.agent}>
          <strong>{zh ? '在哪個 Agent 使用 Texere？' : 'Where will you use Texere?'}</strong>
          {Object.entries(agents).map(([value, { name }]) =>
            <button key={value} aria-pressed={agent === value} onClick={() => setAgent(value)}>{name}</button>)}
          <button aria-pressed={agent === 'all'} onClick={() => setAgent('all')}>{zh ? '兩者都裝' : 'Both agents'}</button>
          <button aria-pressed={agent === 'custom'} onClick={() => setAgent('custom')}>{zh ? '其他 Agent' : 'Other agent'}</button>
        </div>
        <div className="choices" role="group" aria-label={zh ? '案例庫' : 'Case library'}>
          <strong>{zh ? '要參考哪些品牌的影片？' : 'Which films do you want to study?'}</strong>
          {['all','anthropic','openai'].map((value,i) =>
            <button key={value} aria-pressed={brand === value} onClick={() => {
              setBrand(value)
              setReferenceId('')
            }}>{[zh ? '兩個品牌' : 'Both brands','Anthropic','OpenAI'][i]}</button>)}
        </div>
        <p className="install-summary" aria-live="polite">{zh
          ? '安裝至 ' + target + '，附 ' + collection + ' 影片案例，共 ' + visible.length + ' 支。'
          : 'Install for ' + target + ' with ' + visible.length + ' ' + collection + ' film studies.'}</p>
        <Install command={'npx texere install ' + (agent === 'custom' ? './skills' : '--agent ' + agent) + ' --brand ' + brand}/>
        {agent === 'custom' && <p>{zh ? '把 ./skills 換成你的 Agent 讀取 Skill 的目錄。' : 'Replace ./skills with the directory your agent reads skills from.'}</p>}
        {references.length > 0 &&
          <div className="reference">
            <label htmlFor="reference">{t.reference}</label>
            <div className="reference-picker">
              <select id="reference" value={referenceId} onChange={e => setReferenceId(e.target.value)}>
                <option value="">{t.automatic}</option>
                {options}
              </select>
              <Icon><path d="m6 9 6 6 6-6"/></Icon>
            </div>
            {reference && <a href={reference.url} target="_blank" rel="noreferrer">{t.original}
              <Icon><path d="M5 19 19 5M7 5h12v12"/></Icon></a>}
            <p>{t.info()}</p>
          </div>}
      </div>
      <Composer language={language} t={t} agent={agents[agent] ?? {command:''}} task={task} setTask={setTask}
        reference={reference} setReferenceId={setReferenceId}/>
    </div>
  </section>
}
