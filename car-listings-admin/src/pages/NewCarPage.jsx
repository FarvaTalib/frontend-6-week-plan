import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { createCar } from '../api/cars.js'
import { EMPTY_CAR } from '../carSchema.js'
import CarForm from '../components/CarForm.jsx'

function NewCarPage() {
  const navigate = useNavigate()

  useEffect(() => {
    document.title = 'Add a car · Car Listings Admin'
  }, [])

  return (
    <>
      <h1>Add a car</h1>
      <CarForm
        initialValues={EMPTY_CAR}
        submitLabel="Add car"
        cancelTo="/cars"
        onSubmit={createCar}
        onSaved={(car) => navigate(`/cars/${car.id}`, { state: { flash: `Added ${car.title}.` } })}
      />
    </>
  )
}

export default NewCarPage
