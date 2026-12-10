import CarCard from './CarCard.jsx'

function CarList({ cars, favouriteIds, onToggleFavourite }) {
  if (cars.length === 0) {
    return <p className="empty">No cars match this make.</p>
  }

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
