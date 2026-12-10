import { useState } from 'react'
import { useDebounce } from '../hooks/useDebounce.js'
import { useFetch } from '../hooks/useFetch.js'

function DebounceDemo() {
  const [text, setText] = useState('')
  const debounced = useDebounce(text, 500)

  return (
    <div>
      <h3>useDebounce(text, 500)</h3>
      <div className="field">
        <label htmlFor="debounce-input">Type</label>
        <input id="debounce-input" value={text} onChange={(event) => setText(event.target.value)} />
      </div>
      <dl className="race">
        <dt>Typed</dt>
        <dd>{text || '—'}</dd>
        <dt>Debounced</dt>
        <dd>{debounced || '—'}</dd>
      </dl>
    </div>
  )
}

function CarCount({ label }) {
  const { status, data, retry } = useFetch('/cars')

  return (
    <li>
      {label}: {status === 'success' ? `${data.length} cars` : status}{' '}
      <button type="button" onClick={retry}>
        Reload {label.toLowerCase()}
      </button>
    </li>
  )
}

function SharedHookDemo() {
  return (
    <div>
      <h3>Two components, same hook</h3>
      <p>Each calls useFetch('/cars'). Reload one and watch the other.</p>
      <ul className="hook-demo">
        <CarCount label="Left" />
        <CarCount label="Right" />
      </ul>
    </div>
  )
}

function HooksLab() {
  return (
    <div className="effect-lab">
      <DebounceDemo />
      <SharedHookDemo />
    </div>
  )
}

export default HooksLab
