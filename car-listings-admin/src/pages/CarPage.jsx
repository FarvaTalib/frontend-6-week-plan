import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { describeError } from '../api/client.js'
import { useCurrentUser } from '../hooks/useCurrentUser.js'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { useFetch } from '../hooks/useFetch.js'
import { useLocale } from '../hooks/useLocale.js'
import { selectListSearch } from '../store/carsSlice.js'
import { favouriteToggled, selectIsFavourite } from '../store/favouritesSlice.js'

function CarPage() {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const listSearch = useSelector(selectListSearch)
  const isFavourite = useSelector((state) => selectIsFavourite(state, Number(id)))
  const { t, formatPrice, formatKm } = useLocale()
  const { isAdmin } = useCurrentUser()
  const [flash] = useState(location.state?.flash)
  const { status, data: car, error, retry } = useFetch(`/cars/${id}`)
  const notFound = status === 'error' && error.response?.status === 404

  useDocumentTitle(status === 'success' ? car.title : t('car.fallbackTitle'))

  useEffect(() => {
    if (location.state?.flash) navigate(location.pathname, { replace: true, state: null })
  }, [location.state, location.pathname, navigate])

  if (status === 'loading') return <p className="notice">{t('car.loading')}</p>

  if (notFound) {
    return (
      <>
        <h1>{t('car.notFound')}</h1>
        <p>{t('car.notFoundBody', { id })}</p>
        <Link to="/cars">{t('car.backToAll')}</Link>
      </>
    )
  }

  if (status === 'error') {
    return (
      <>
        <h1>{t('car.fallbackTitle')}</h1>
        <div className="notice notice--error" role="alert">
          <p>{describeError(error, t)}</p>
          <button type="button" onClick={retry}>
            {t('common.tryAgain')}
          </button>
        </div>
      </>
    )
  }

  return (
    <article className="car-detail">
      <p>
        <Link to={`/cars${listSearch}`}>{t('car.allCars')}</Link>
      </p>
      <h1>{car.title}</h1>
      {flash && (
        <p className="flash" role="status">
          {flash}
        </p>
      )}
      <dl className="car-detail__specs">
        <dt>{t('car.price')}</dt>
        <dd>{formatPrice(car.price)}</dd>
        <dt>{t('car.make')}</dt>
        <dd>{car.make}</dd>
        <dt>{t('car.body')}</dt>
        <dd>{car.body}</dd>
        <dt>{t('car.mileage')}</dt>
        <dd>{formatKm(car.km)}</dd>
        <dt>{t('car.location')}</dt>
        <dd>{car.location}</dd>
        <dt>{t('car.vin')}</dt>
        <dd>
          <code dir="ltr">{car.vin}</code>
        </dd>
      </dl>
      <div className="actions">
        {isAdmin && (
          <Link className="button" to="edit">
            {t('car.edit')}
          </Link>
        )}
        <button type="button" aria-pressed={isFavourite} onClick={() => dispatch(favouriteToggled(car.id))}>
          {isFavourite ? t('car.saved') : t('car.save')}
        </button>
      </div>
    </article>
  )
}

export default CarPage
