import CarCard from './CarCard.jsx'

function CarList({ cars }) {
  if (cars.length === 0) {
    return <p className="empty">No cars match this make.</p>
  }

  return (
    <ul className="car-list">
      {cars.map((car) => (
        <li key={car.id}>
          <CarCard car={car} />
        </li>
      ))}
    </ul>
  )
}

export default CarList
