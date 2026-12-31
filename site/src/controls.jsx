import React, { createContext, useContext, useEffect, useRef, useState } from 'react'

export const Labels = createContext()

export function Icon({ children }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
}

export function CopyButton({ value, label, children }) {
  const text = useContext(Labels)
  const [status, setStatus] = useState('')
  const fallback = useRef(null)

  useEffect(() => {
    if (!status) return
    if (status === 'select') fallback.current.select()
    const timer = setTimeout(() => setStatus(''), status === 'select' ? 15000 : 2400)
    return () => clearTimeout(timer)
  }, [status])
  useEffect(() => { setStatus('') }, [value])

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setStatus('copied')
    } catch {
      setStatus('select')
    }
  }

  return <div className="copy">
    <button onClick={copy} disabled={!value} title={label} aria-label={children ? label + ' ' + value : label}>
      {children || label}
      <Icon>{status === 'copied' ? <path d="m4 12 5 5L20 6"/> :
        <><path d="M15 6V3H3v12h3"/><path d="M9 9h12v12H9z"/></>}</Icon>
    </button>
    <span role="status">{text[status]}</span>
    {status === 'select' && <textarea ref={fallback} aria-label={text.select} readOnly value={value}/>}
  </div>
}

export function Install({ options = '', brand = 'all' }) {
  const name = brand === 'all' ? 'skill' : brand + '-skill'
  const command = 'npx @texere-labs/' + name + ' install' + (options ? ' ' + options : '')
  const text = useContext(Labels)
  return <div className="install">
    <CopyButton label={text.copy} value={command}>
      <span aria-hidden="true">$</span><code>{command.split(' ').map((word, i) => <React.Fragment key={i}>{i > 0 && ' '}<bdi>{word}</bdi></React.Fragment>)}</code>
    </CopyButton>
  </div>
}
