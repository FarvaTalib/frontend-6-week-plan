import { describeError } from '../api/client.js'
import { useLocale } from '../hooks/useLocale.js'
import CarList from './CarList.jsx'

function Listings({ status, error, cars, onRetry, favouriteIds, onToggleFavourite }) {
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

  if (status === 'loading' && cars.length === 0) {
    return <p className="notice">{t('cars.loading')}</p>
  }

  if (cars.length === 0) {
    return <p className="empty">{t('cars.empty')}</p>
  }

  return (
    <div className={status === 'loading' ? 'is-refreshing' : undefined} aria-busy={status === 'loading'}>
      <CarList cars={cars} favouriteIds={favouriteIds} onToggleFavourite={onToggleFavourite} />
    </div>
  )
}

export default Listings
