import CarCard from './CarCard.jsx'

function CarList({ cars, favouriteIds, onToggleFavourite }) {
  return (
    <ul className="car-list">
      {cars.map((car) => (
        <li key={car.id}>
          <CarCard
            car={car}
            isFavourite={favouriteIds.includes(car.id)}
            onToggleFavourite={onToggleFavourite}
          />
        </li>
      ))}
    </ul>
  )
}

export default CarList
