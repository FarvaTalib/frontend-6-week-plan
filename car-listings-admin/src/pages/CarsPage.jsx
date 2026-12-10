import { Link, useOutletContext, useSearchParams } from 'react-router-dom'
import Listings from '../components/Listings.jsx'
import MakeFilter from '../components/MakeFilter.jsx'
import Panel from '../components/Panel.jsx'
import SortSelect from '../components/SortSelect.jsx'
import { useDebounce } from '../hooks/useDebounce.js'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { useFetch } from '../hooks/useFetch.js'
import { useLocale } from '../hooks/useLocale.js'

const comparePrice = {
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
}

function CarsPage() {
  const { favouriteIds, toggleFavourite } = useOutletContext()
  const { t } = useLocale()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const make = searchParams.get('make') ?? ''
  const sort = searchParams.get('sort') ?? ''

  const debouncedQuery = useDebounce(query, 300)
  const { status, data: cars = [], error, retry } = useFetch('/cars', { q: debouncedQuery })
  useDocumentTitle(t('cars.title'))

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
  const listStatus = query !== debouncedQuery ? 'loading' : status

  const statusText = {
    loading: t('cars.loading'),
    error: t('cars.loadError'),
    success: [t('cars.count', { count: visibleCars.length }), make && t('cars.fromMake', { make })].filter(Boolean).join(' '),
  }[listStatus]

  return (
    <>
      <h1>{t('cars.title')}</h1>

      <Panel title={t('cars.filters')}>
        <div className="filters">
          <div className="field">
            <label htmlFor="search">{t('cars.search')}</label>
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
        {hasFilters && <Link to="/cars">{t('cars.clearFilters')}</Link>}
      </Panel>

      <Panel title={t('cars.listings')}>
        <Listings
          status={listStatus}
          error={error}
          cars={visibleCars}
          onRetry={retry}
          favouriteIds={favouriteIds}
          onToggleFavourite={toggleFavourite}
        />
      </Panel>
    </>
  )
}

export default CarsPage
