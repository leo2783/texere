import React, { useState } from 'react'
import { CopyButton, Icon, Install } from './controls.jsx'

const references = __TEXERE_REFERENCES__
const agents = {
  codex: { name: 'Codex', command: '$texere' },
  claude: { name: 'Claude Code', command: '/texere' },
}

const labels = {
  zh: {
    start: '安裝與使用',
    install: '在終端機安裝',
    choose: '選擇 Agent，用 Node.js 24.22.3 以上版本執行安裝指令。',
    agent: '選擇 Agent',
    task: '選擇任務',
    examples: {
      film: ['製作宣傳片', '用這張星圖做一支 20 秒的宣傳片。先讓我看全景與跟拍月球兩種開場，再依我的選擇剪輯。'],
      plan: ['規劃分鏡', '用同一段操作錄影設計兩版分鏡。一版先展示結果，另一版從操作開始。把兩版放在同一頁讓我比較。'],
      gaps: ['檢查素材', '檢查這個專案的截圖和錄影，列出還看不出操作結果的功能，按優先順序整理補拍清單。'],
    },
    message: '編輯給 Agent 的訊息', reset: '還原範例', copy: '複製訊息',
    reference: '參考案例', automatic: '由 Texere 選擇', original: '觀看原片',
    info: n => <>
      已選擇 {n} 個影片案例。<br/>
      指定案例後，Agent 會參考它的構圖與節奏，規劃分鏡或找出缺少的鏡頭。
    </>,
    missing: ref => '對照內建案例《' + ref.title + '》，指出哪些鏡頭需要補拍。',
    use: ref => '請參考內建案例《' + ref.title + '》的構圖與節奏，依本專案素材調整。',
  },
  en: {
    start: 'Get started',
    install: 'Install in your terminal',
    choose: 'Choose your agent and run the install command with Node.js 24.22.3 or later.',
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
    info: n => 'Your selection includes ' + n + ' films. Choose one to guide how your agent frames and paces the storyboard with your own footage.',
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
  const visible = references.filter(r => brand === 'all' || (r.source === 'Anthropic' ? 'anthropic' : 'openai') === brand)
  const bySource = Object.groupBy(visible, ref => ref.source)
  const t = labels[language]
  const [task, setTask] = useState('film')
  const [referenceId, setReferenceId] = useState('')
  const reference = references.find(ref => ref.id === referenceId)

  return <section id="install" className="block">
    <h2>{t.start}</h2>
    <div className="setup">
      <div>
        <h3>{t.install}</h3>
        <p>{t.choose}</p>
        <div className="choices" role="group" aria-label={t.agent}>
          <strong>{zh ? '安裝位置' : 'Install to'}</strong>
          {Object.entries(agents).map(([value, { name }]) =>
            <button key={value} aria-pressed={agent === value} onClick={() => setAgent(value)}>{name}</button>)}
          <button aria-pressed={agent === 'all'} onClick={() => setAgent('all')}>{zh ? '全部' : 'All agents'}</button>
          <button aria-pressed={agent === 'custom'} onClick={() => setAgent('custom')}>{zh ? '自訂目錄' : 'Custom folder'}</button>
        </div>
        <div className="choices" role="group" aria-label={zh ? '案例庫' : 'Case library'}>
          <strong>{zh ? '案例庫' : 'Cases'}</strong>
          {['all','anthropic','openai'].map((value,i) =>
            <button key={value} aria-pressed={brand === value} onClick={() => {
              setBrand(value)
              setReferenceId('')
            }}>{[zh ? '全部' : 'All cases','Anthropic','OpenAI'][i]}</button>)}
        </div>
        <Install command={'npx texere install ' + (agent === 'custom' ? './skills' : '--agent ' + agent) + ' --brand ' + brand}/>
        {agent === 'custom' && <p>{zh ? '把 ./skills 換成你的 Agent 讀取 Skill 的目錄。' : 'Replace ./skills with the directory your agent reads skills from.'}</p>}
        {references.length > 0 &&
          <div className="reference">
            <label htmlFor="reference">{t.reference}</label>
            <div className="reference-picker">
              <select id="reference" value={referenceId} onChange={e => setReferenceId(e.target.value)}>
                <option value="">{t.automatic}</option>
                {Object.entries(bySource).map(([source, films]) =>
                  <optgroup key={source} label={source}>
                    {films.map(({id, title}) => <option key={id} lang="en" value={id}>{title}</option>)}
                  </optgroup>)}
              </select>
              <Icon><path d="m6 9 6 6 6-6"/></Icon>
            </div>
            {reference && <a href={reference.url} target="_blank" rel="noreferrer">{t.original}
              <Icon><path d="M5 19 19 5M7 5h12v12"/></Icon></a>}
            <p>{t.info(visible.length)}</p>
          </div>}
      </div>
      <Composer language={language} t={t} agent={agents[agent] ?? {command:''}} task={task} setTask={setTask}
        reference={reference} setReferenceId={setReferenceId}/>
    </div>
  </section>
}
