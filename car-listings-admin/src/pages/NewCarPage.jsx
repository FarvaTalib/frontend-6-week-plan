import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { createCar } from '../api/cars.js'
import { EMPTY_CAR } from '../carSchema.js'
import CarForm from '../components/CarForm.jsx'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { useLocale } from '../hooks/useLocale.js'
import { carSaved } from '../store/carsSlice.js'

function NewCarPage() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { t } = useLocale()
  useDocumentTitle(t('form.addTitle'))

  return (
    <>
      <h1>{t('form.addTitle')}</h1>
      <CarForm
        initialValues={EMPTY_CAR}
        submitLabel={t('form.add')}
        cancelTo="/cars"
        onSubmit={createCar}
        onSaved={(car) => {
          dispatch(carSaved())
          navigate(`/cars/${car.id}`, { state: { flash: t('car.added', { title: car.title }) } })
        }}
      />
    </>
  )
}

export default NewCarPage
