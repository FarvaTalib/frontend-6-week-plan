import CarCard from './CarCard.jsx'

function CarList({ cars }) {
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
