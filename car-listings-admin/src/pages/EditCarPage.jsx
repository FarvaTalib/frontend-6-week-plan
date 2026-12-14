import { useDispatch } from 'react-redux'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { updateCar } from '../api/cars.js'
import { describeError } from '../api/client.js'
import { toFormValues } from '../carSchema.js'
import CarForm from '../components/CarForm.jsx'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { useFetch } from '../hooks/useFetch.js'
import { useLocale } from '../hooks/useLocale.js'
import { carSaved } from '../store/carsSlice.js'

function EditCarPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { t } = useLocale()
  const { status, data: car, error, retry } = useFetch(`/cars/${id}`)
  const notFound = status === 'error' && error.response?.status === 404

  useDocumentTitle(t('form.editTitle', { title: status === 'success' ? car.title : t('car.fallbackTitle') }))

  if (status === 'loading') return <p className="notice">{t('car.loading')}</p>

  if (notFound) {
    return (
      <>
        <h1>{t('car.notFound')}</h1>
        <Link to="/cars">{t('car.backToAll')}</Link>
      </>
    )
  }

  if (status === 'error') {
    return (
      <>
        <h1>{t('form.editTitle', { title: t('car.fallbackTitle') })}</h1>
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
    <>
      <h1>{t('form.editTitle', { title: car.title })}</h1>
      <CarForm
        key={car.id}
        initialValues={toFormValues(car)}
        submitLabel={t('form.saveChanges')}
        cancelTo={`/cars/${id}`}
        onSubmit={(values) => updateCar(id, values)}
        onSaved={(saved) => {
          dispatch(carSaved())
          navigate(`/cars/${saved.id}`, { state: { flash: t('car.updated') } })
        }}
      />
    </>
  )
}

export default EditCarPage
