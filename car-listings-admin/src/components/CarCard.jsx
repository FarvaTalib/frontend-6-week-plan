const formatAed = (n) => `AED ${n.toLocaleString('en-US')}`
const formatKm = (n) => `${n.toLocaleString('en-US')} km`

function CarCard({ car }) {
  console.log('render CarCard', car.id)

  return (
    <article className="car-card">
      <h3 className="car-card__title">{car.title}</h3>
      <dl className="car-card__specs">
        <dt>Mileage</dt>
        <dd>{formatKm(car.km)}</dd>
        <dt>Body</dt>
        <dd>{car.body}</dd>
        <dt>Location</dt>
        <dd>{car.location}</dd>
      </dl>
      <p className="car-card__price">{formatAed(car.price)}</p>
    </article>
  )
}

export default CarCard
