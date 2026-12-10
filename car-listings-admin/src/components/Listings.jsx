import CarList from './CarList.jsx'

function Listings({ status, error, cars, onRetry, favouriteIds, onToggleFavourite }) {
  if (status === 'error') {
    return (
      <div className="notice notice--error" role="alert">
        <p>{error}</p>
        <button type="button" onClick={onRetry}>
          Try again
        </button>
      </div>
    )
  }

  if (status === 'loading' && cars.length === 0) {
    return <p className="notice">Loading cars…</p>
  }

  if (cars.length === 0) {
    return <p className="empty">No cars match your search and filters.</p>
  }

  return (
    <div className={status === 'loading' ? 'is-refreshing' : undefined} aria-busy={status === 'loading'}>
      <CarList cars={cars} favouriteIds={favouriteIds} onToggleFavourite={onToggleFavourite} />
    </div>
  )
}

export default Listings
