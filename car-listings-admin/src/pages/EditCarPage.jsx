import axios from 'axios'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { fetchCar, updateCar } from '../api/cars.js'
import { describeError } from '../api/client.js'
import { toFormValues } from '../carSchema.js'
import CarForm from '../components/CarForm.jsx'

function EditCarPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [car, setCar] = useState(null)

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
    document.title = `Edit ${car ? car.title : 'car'} · Car Listings Admin`
  }, [car])

  if (status === 'loading') return <p className="notice">Loading car…</p>

  if (status === 'not-found') {
    return (
      <>
        <h1>Car not found</h1>
        <Link to="/cars">Back to all cars</Link>
      </>
    )
  }

  if (status === 'error') {
    return (
      <>
        <h1>Edit car</h1>
        <div className="notice notice--error" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </button>
        </div>
      </>
    )
  }

  return (
    <>
      <h1>Edit {car.title}</h1>
      <CarForm
        initialValues={toFormValues(car)}
        submitLabel="Save changes"
        cancelTo={`/cars/${id}`}
        onSubmit={(values) => updateCar(id, values)}
        onSaved={(saved) => navigate(`/cars/${saved.id}`, { state: { flash: 'Car updated.' } })}
      />
    </>
  )
}

export default EditCarPage
