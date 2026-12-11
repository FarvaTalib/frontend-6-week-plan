import { Link, NavLink, Outlet, useSearchParams } from 'react-router-dom'
import { describeError } from '../api/client.js'
import { useDebounce } from '../hooks/useDebounce.js'
import { useFetch } from '../hooks/useFetch.js'
import { useLocale } from '../hooks/useLocale.js'

function DealerList({ status, error, dealers, query, search, onRetry }) {
  const { t } = useLocale()

  if (status === 'error') {
    return (
      <div className="notice notice--error" role="alert">
        <p>{describeError(error, t)}</p>
        <button type="button" onClick={onRetry}>
          {t('common.tryAgain')}
        </button>
      </div>
    )
  }

  if (status === 'loading' && dealers.length === 0) return <p className="notice">{t('dealers.loading')}</p>

  if (dealers.length === 0) {
    return <p className="empty">{query ? t('dealers.noMatch', { query }) : t('dealers.none')}</p>
  }

  return (
    <ul className={status === 'loading' ? 'dealer-list is-refreshing' : 'dealer-list'} aria-busy={status === 'loading'}>
      {dealers.map((dealer) => (
        <li key={dealer.id}>
          <NavLink to={{ pathname: String(dealer.id), search }}>
            <span className="dealer-list__name">{dealer.name}</span>
            <span className="dealer-list__city">{dealer.city}</span>
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

function DealersPage() {
  const { t } = useLocale()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const debouncedQuery = useDebounce(query, 300)
  const { status, data: dealers = [], error, retry } = useFetch('/dealers', { q: debouncedQuery })
  const listStatus = query !== debouncedQuery ? 'loading' : status
  const search = searchParams.toString() ? `?${searchParams}` : ''

  function setQuery(value) {
    setSearchParams(
      (params) => {
        if (value) params.set('q', value)
        else params.delete('q')
        return params
      },
      { replace: query !== '' },
    )
  }

  return (
    <>
      <h1>{t('dealers.title')}</h1>
      <div className="dealers">
        <section className="panel dealers__list" aria-labelledby="dealer-list-title">
          <h2 id="dealer-list-title" className="panel__title">
            {t('dealers.list')}
          </h2>
          <div className="field">
            <label htmlFor="dealer-search">{t('dealers.search')}</label>
            <input id="dealer-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
          <p role="status">
            {listStatus === 'success' && t('dealers.count', { count: dealers.length })}
            {listStatus === 'loading' && t('dealers.loading')}
          </p>
          {query && <Link to="/dealers">{t('cars.clearFilters')}</Link>}
          <DealerList status={listStatus} error={error} dealers={dealers} query={query} search={search} onRetry={retry} />
        </section>
        <section className="panel dealers__detail">
          <Outlet context={{ reloadDealers: retry, search }} />
        </section>
      </div>
    </>
  )
}

export default DealersPage
