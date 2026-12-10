import axios from 'axios'
import { useEffect, useState } from 'react'
import { fetchCars } from '../api/cars.js'
import { describeError } from '../api/client.js'

const RACE_STEPS = [
  { q: 'Toy', delay: 1.5 },
  { q: 'Toyota Camry', delay: 0.2 },
]

const RACE_MODES = {
  none: 'No cleanup (the bug)',
  ignore: 'Ignore flag',
  abort: 'AbortController',
}

function DependencyDemo() {
  const [tick, setTick] = useState(0)
  const [carId, setCarId] = useState(1)

  useEffect(() => {
    console.log('[effect lab] no array: ran')
  })

  useEffect(() => {
    console.log('[effect lab] []: ran')
    return () => console.log('[effect lab] []: cleanup')
  }, [])

  useEffect(() => {
    console.log(`[effect lab] [carId]: ran for car ${carId}`)
    return () => console.log(`[effect lab] [carId]: cleanup for car ${carId}`)
  }, [carId])

  return (
    <div>
      <h3>When does an effect run?</h3>
      <p>Open the browser console, then click.</p>
      <div className="actions">
        <button type="button" onClick={() => setTick((n) => n + 1)}>
          Re-render (tick {tick})
        </button>
        <button type="button" onClick={() => setCarId((id) => (id % 3) + 1)}>
          Next car (car {carId})
        </button>
      </div>
    </div>
  )
}

function RaceDemo() {
  const [mode, setMode] = useState('none')
  const [search, setSearch] = useState(null)
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!search) return
    let ignore = false
    const controller = new AbortController()

    fetchCars(search.q, { delay: search.delay, signal: mode === 'abort' ? controller.signal : undefined })
      .then((cars) => {
        if (!ignore) setResult({ q: search.q, titles: cars.map((car) => car.title) })
      })
      .catch((err) => {
        if (!axios.isCancel(err) && !ignore) setResult({ q: search.q, titles: [], error: describeError(err) })
      })

    return () => {
      if (mode === 'ignore') ignore = true
      if (mode === 'abort') controller.abort()
    }
  }, [search, mode])

  function run() {
    setResult(null)
    setSearch(RACE_STEPS[0])
    setTimeout(() => setSearch(RACE_STEPS[1]), 100)
  }

  function changeMode(event) {
    setMode(event.target.value)
    setSearch(null)
    setResult(null)
  }

  const stale = result && search && result.q !== search.q

  return (
    <div>
      <h3>Race: “Toy” then “Toyota Camry”</h3>
      <p>“Toy” takes 1.5 s to answer, “Toyota Camry” takes 0.2 s.</p>
      <div className="field">
        <label htmlFor="race-mode">Cleanup</label>
        <select id="race-mode" value={mode} onChange={changeMode}>
          {Object.entries(RACE_MODES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className="actions">
        <button type="button" onClick={run}>
          Type “Toy”, then “Toyota Camry”
        </button>
      </div>
      <dl className="race">
        <dt>Search box</dt>
        <dd>{search ? search.q : '—'}</dd>
        <dt>Results are for</dt>
        <dd>{result ? `${result.q} (${result.titles.length} ${result.titles.length === 1 ? 'car' : 'cars'})` : '—'}</dd>
      </dl>
      <p role="status" className={stale ? 'error' : undefined}>
        {!result ? '' : stale ? 'Stale: the old “Toy” answer overwrote the newer one.' : 'Results match the search box.'}
      </p>
    </div>
  )
}

function EffectLab() {
  return (
    <div className="effect-lab">
      <DependencyDemo />
      <RaceDemo />
    </div>
  )
}

export default EffectLab
