import axios from 'axios'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { fetchCar } from '../api/cars.js'
import { describeError } from '../api/client.js'
import { formatAed, formatKm } from '../format.js'

function CarPage() {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { favouriteIds, toggleFavourite } = useOutletContext()
  const [flash] = useState(location.state?.flash)

  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [car, setCar] = useState(null)

  useEffect(() => {
    if (location.state?.flash) navigate(location.pathname, { replace: true, state: null })
  }, [location.state, location.pathname, navigate])

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      setStatus('loading')
      try {
        setCar(await fetchCar(id, { signal: controller.signal }))
        setStatus('success')
      } catch (err) {
        if (axios.isCancel(err)) return
        setError(describeError(err))
        setStatus(err.response?.status === 404 ? 'not-found' : 'error')
      }
    }

    load()
    return () => controller.abort()
  }, [id, attempt])

  useEffect(() => {
    document.title = `${car ? car.title : 'Car'} · Car Listings Admin`
  }, [car])

  if (status === 'loading') return <p className="notice">Loading car…</p>

  if (status === 'not-found') {
    return (
      <>
        <h1>Car not found</h1>
        <p>There is no car with id “{id}”.</p>
        <Link to="/cars">Back to all cars</Link>
      </>
    )
  }

  if (status === 'error') {
    return (
      <>
        <h1>Car</h1>
        <div className="notice notice--error" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </button>
        </div>
      </>
    )
  }

  const isFavourite = favouriteIds.includes(car.id)

  return (
    <article className="car-detail">
      <p>
        <Link to="/cars">← All cars</Link>
      </p>
      <h1>{car.title}</h1>
      {flash && (
        <p className="flash" role="status">
          {flash}
        </p>
      )}
      <dl className="car-detail__specs">
        <dt>Price</dt>
        <dd>{formatAed(car.price)}</dd>
        <dt>Make</dt>
        <dd>{car.make}</dd>
        <dt>Body</dt>
        <dd>{car.body}</dd>
        <dt>Mileage</dt>
        <dd>{formatKm(car.km)}</dd>
        <dt>Location</dt>
        <dd>{car.location}</dd>
        <dt>VIN</dt>
        <dd>
          <code>{car.vin}</code>
        </dd>
      </dl>
      <div className="actions">
        <Link className="button" to="edit">
          Edit
        </Link>
        <button type="button" aria-pressed={isFavourite} onClick={() => toggleFavourite(car.id)}>
          {isFavourite ? 'Saved' : 'Save'}
        </button>
      </div>
    </article>
  )
}

export default CarPage
