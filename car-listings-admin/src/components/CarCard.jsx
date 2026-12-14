import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { useLocale } from '../hooks/useLocale.js'
import { favouriteToggled, selectIsFavourite } from '../store/favouritesSlice.js'

function CarCard({ car }) {
  const { t, formatPrice, formatKm } = useLocale()
  const dispatch = useDispatch()
  const isFavourite = useSelector((state) => selectIsFavourite(state, car.id))

  return (
    <article className="car-card">
      <h3 className="car-card__title">
        <Link to={`/cars/${car.id}`}>{car.title}</Link>
      </h3>
      <dl className="car-card__specs">
        <dt>{t('car.mileage')}</dt>
        <dd>{formatKm(car.km)}</dd>
        <dt>{t('car.body')}</dt>
        <dd>{car.body}</dd>
        <dt>{t('car.location')}</dt>
        <dd>{car.location}</dd>
      </dl>
      <p className="car-card__price">{formatPrice(car.price)}</p>
      <button
        type="button"
        className="favourite"
        aria-label={t('car.saveLabel', { title: car.title })}
        aria-pressed={isFavourite}
        onClick={() => dispatch(favouriteToggled(car.id))}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
          <path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3.3 5 6.8 5c2 0 3.5 1.1 4.2 2.4h2C13.7 6.1 15.2 5 17.2 5c3.5 0 5.6 3.6 4.3 6.8C19.5 16.4 12 21 12 21z" />
        </svg>
      </button>
    </article>
  )
}

export default CarCard
