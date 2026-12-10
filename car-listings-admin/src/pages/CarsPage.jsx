import axios from 'axios'
import { useEffect, useState } from 'react'
import { Link, useOutletContext, useSearchParams } from 'react-router-dom'
import { fetchCars } from '../api/cars.js'
import { describeError } from '../api/client.js'
import Listings from '../components/Listings.jsx'
import MakeFilter from '../components/MakeFilter.jsx'
import Panel from '../components/Panel.jsx'
import SortSelect from '../components/SortSelect.jsx'

const comparePrice = {
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
}

function CarsPage() {
  const { favouriteIds, toggleFavourite } = useOutletContext()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const make = searchParams.get('make') ?? ''
  const sort = searchParams.get('sort') ?? ''

  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [cars, setCars] = useState([])

  useEffect(() => {
    document.title = 'Cars · Car Listings Admin'
  }, [])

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

  function setParam(name, value, options) {
    setSearchParams((params) => {
      if (value) params.set(name, value)
      else params.delete(name)
      return params
    }, options)
  }

  const makes = [...new Set([...cars.map((car) => car.make), ...(make ? [make] : [])])].toSorted()
  const filtered = make ? cars.filter((car) => car.make === make) : cars
  const visibleCars = sort ? filtered.toSorted(comparePrice[sort]) : filtered
  const hasFilters = Boolean(query || make || sort)

  const statusText = {
    loading: 'Loading cars…',
    error: 'Could not load cars.',
    success: `${visibleCars.length} ${visibleCars.length === 1 ? 'car' : 'cars'}${make ? ` from ${make}` : ''}`,
  }[status]

  return (
    <>
      <h1>Cars</h1>

      <Panel title="Filters">
        <div className="filters">
          <div className="field">
            <label htmlFor="search">Search</label>
            <input
              id="search"
              type="search"
              value={query}
              onChange={(event) => setParam('q', event.target.value, { replace: query !== '' })}
            />
          </div>
          <MakeFilter makes={makes} value={make} onChange={(value) => setParam('make', value)} />
          <SortSelect value={sort} onChange={(value) => setParam('sort', value)} />
        </div>
        <p role="status">{statusText}</p>
        {hasFilters && <Link to="/cars">Clear filters</Link>}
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
    </>
  )
}

export default CarsPage
