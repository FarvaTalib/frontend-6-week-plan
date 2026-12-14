import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useSearchParams } from 'react-router-dom'
import Listings from '../components/Listings.jsx'
import MakeFilter from '../components/MakeFilter.jsx'
import Pagination from '../components/Pagination.jsx'
import Panel from '../components/Panel.jsx'
import SortSelect from '../components/SortSelect.jsx'
import { useDebounce } from '../hooks/useDebounce.js'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { useLocale } from '../hooks/useLocale.js'
import {
  fetchCars,
  fetchMakes,
  listParamsChanged,
  selectCars,
  selectCarsError,
  selectCarsStatus,
  selectListSearch,
  selectMakes,
  selectPageCount,
  selectTotal,
  toListSearch,
} from '../store/carsSlice.js'

function CarsPage() {
  const { t } = useLocale()
  const dispatch = useDispatch()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const make = searchParams.get('make') ?? ''
  const sort = searchParams.get('sort') ?? ''
  const page = Math.max(Number(searchParams.get('page')) || 1, 1)

  const debouncedQuery = useDebounce(query, 300)
  const cars = useSelector(selectCars)
  const status = useSelector(selectCarsStatus)
  const error = useSelector(selectCarsError)
  const total = useSelector(selectTotal)
  const pageCount = useSelector(selectPageCount)
  const makes = useSelector(selectMakes)
  const loadedSearch = useSelector(selectListSearch)
  useDocumentTitle(t('cars.title'))

  useEffect(() => {
    dispatch(fetchMakes())
  }, [dispatch])

  useEffect(() => {
    dispatch(listParamsChanged({ filters: { q: debouncedQuery, make, sort }, page }))
    const request = dispatch(fetchCars())
    return () => request.abort()
  }, [dispatch, debouncedQuery, make, sort, page])

  function setParam(name, value, options) {
    setSearchParams((params) => {
      if (value) params.set(name, value)
      else params.delete(name)
      params.delete('page')
      return params
    }, options)
  }

  const hasFilters = Boolean(query || make || sort)
  const isCurrent = query === debouncedQuery && loadedSearch === toListSearch({ q: query, make, sort }, page)
  const listStatus = isCurrent && status !== 'idle' ? status : 'loading'

  const statusText = {
    loading: t('cars.loading'),
    error: t('cars.loadError'),
    success: [t('cars.count', { count: total }), make && t('cars.fromMake', { make })].filter(Boolean).join(' '),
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
        <Listings status={listStatus} error={error} cars={cars} onRetry={() => dispatch(fetchCars())} />
        <Pagination page={page} pageCount={pageCount} />
      </Panel>
    </>
  )
}

export default CarsPage
