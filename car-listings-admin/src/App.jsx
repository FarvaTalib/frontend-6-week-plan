import './App.css'

const cars = [
  { id: 1, make: 'Toyota', model: 'Corolla', year: 2021, price: 54000 },
  { id: 2, make: 'Nissan', model: 'Patrol', year: 2020, price: 165000 },
  { id: 3, make: 'Kia', model: 'Picanto', year: 2022, price: 36500 },
]

const Title = ({ car }) => <h2 className="title">{car.make}</h2>

function App() {
  return (
    <main className="admin">
      <h1>Car Listings Admin</h1>
      <ul className="listings">
        {cars.map((car) => (
          <li key={car.id} className="listing">
            <Title car={car} />
            <p>
              {car.year} {car.model} · AED {car.price.toLocaleString('en-US')}
            </p>
          </li>
        ))}
      </ul>
    </main>
  )
}

export default App
