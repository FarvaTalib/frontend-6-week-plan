import axios from 'axios'
import { useEffect, useState } from 'react'
import './App.css'
import { createCar, fetchCars } from './api/cars.js'
import { describeError, usingMockApi } from './api/client.js'
import AddCarForm from './components/AddCarForm.jsx'
import EffectLab from './components/EffectLab.jsx'
import KeyDemo from './components/KeyDemo.jsx'
import Listings from './components/Listings.jsx'
import MakeFilter from './components/MakeFilter.jsx'
import Panel from './components/Panel.jsx'
import SortSelect from './components/SortSelect.jsx'
import StateLab from './components/StateLab.jsx'

const SAVED_KEY = 'car-listings-admin:saved'

const comparePrice = {
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
}

function readSavedIds() {
  try {
    return JSON.parse(localStorage.getItem(SAVED_KEY)) ?? []
  } catch {
    return []
  }
}

function App() {
  const [query, setQuery] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [cars, setCars] = useState([])
  const [favouriteIds, setFavouriteIds] = useState(readSavedIds)
  const [make, setMake] = useState('')
  const [sort, setSort] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      setStatus('loading')
      try {
        const data = await fetchCars(query, { signal: controller.signal })
        setCars(data)
        setStatus('success')
      } catch (err) {
        if (axios.isCancel(err)) return
        setError(describeError(err))
        setStatus('error')
      }
    }

    load()
    return () => controller.abort()
  }, [query, attempt])

  useEffect(() => {
    localStorage.setItem(SAVED_KEY, JSON.stringify(favouriteIds))
  }, [favouriteIds])

  const makes = [...new Set(cars.map((car) => car.make))].toSorted()
  const filtered = make ? cars.filter((car) => car.make === make) : cars
  const visibleCars = sort ? filtered.toSorted(comparePrice[sort]) : filtered

  function toggleFavourite(id) {
    setFavouriteIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
  }

  async function addCar(car) {
    const saved = await createCar(car)
    setCars((current) => [...current, saved])
  }

  const statusText = {
    loading: 'Loading cars…',
    error: 'Could not load cars.',
    success: `${visibleCars.length} ${visibleCars.length === 1 ? 'car' : 'cars'}${make ? ` from ${make}` : ''}`,
  }[status]

  return (
    <main className="admin">
      <header className="admin__header">
        <h1>Car Listings Admin</h1>
        <p className="saved-count">Saved: {favouriteIds.length}</p>
      </header>
      {usingMockApi && (
        <p className="notice">
          Demo build: no Rails server here, so an in-browser mock API answers instead. Add <code>?delay=3</code> or{' '}
          <code>?fail</code> to the address to see the loading and error states.
        </p>
      )}

      <Panel title="Filters">
        <div className="filters">
          <div className="field">
            <label htmlFor="search">Search</label>
            <input id="search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
          <MakeFilter makes={makes} value={make} onChange={setMake} />
          <SortSelect value={sort} onChange={setSort} />
        </div>
        <p role="status">{statusText}</p>
      </Panel>

      <Panel title="Listings">
        <Listings
          status={status}
          error={error}
          cars={visibleCars}
          onRetry={() => setAttempt((n) => n + 1)}
          favouriteIds={favouriteIds}
          onToggleFavourite={toggleFavourite}
        />
      </Panel>

      <Panel title="Add a car">
        <AddCarForm makes={makes} onAdd={addCar} />
      </Panel>

      <Panel title="Effect lab">
        <EffectLab />
      </Panel>

      <Panel title="State lab">
        <StateLab />
      </Panel>

      <Panel title="Why keys matter">
        <KeyDemo />
      </Panel>
    </main>
  )
}

export default App
