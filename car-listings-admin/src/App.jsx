import { useRef, useState } from 'react'
import './App.css'
import { cars as initialCars } from './data/cars.js'
import AddCarForm from './components/AddCarForm.jsx'
import CarList from './components/CarList.jsx'
import KeyDemo from './components/KeyDemo.jsx'
import MakeFilter from './components/MakeFilter.jsx'
import Panel from './components/Panel.jsx'
import SortSelect from './components/SortSelect.jsx'
import StateLab from './components/StateLab.jsx'

const comparePrice = {
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
}

function App() {
  const [cars, setCars] = useState(initialCars)
  const [favouriteIds, setFavouriteIds] = useState([])
  const [make, setMake] = useState('')
  const [sort, setSort] = useState('')
  const nextId = useRef(1)

  const makes = [...new Set(cars.map((car) => car.make))].toSorted()
  const filtered = make ? cars.filter((car) => car.make === make) : cars
  const visibleCars = sort ? filtered.toSorted(comparePrice[sort]) : filtered

  function toggleFavourite(id) {
    setFavouriteIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
  }

  function addCar(car) {
    const id = `new-${nextId.current}`
    nextId.current += 1
    setCars((current) => [...current, { ...car, id }])
  }

  return (
    <main className="admin">
      <header className="admin__header">
        <h1>Car Listings Admin</h1>
        <p className="saved-count">Saved: {favouriteIds.length}</p>
      </header>

      <Panel title="Filters">
        <div className="filters">
          <MakeFilter makes={makes} value={make} onChange={setMake} />
          <SortSelect value={sort} onChange={setSort} />
        </div>
        <p role="status">
          {visibleCars.length} {visibleCars.length === 1 ? 'car' : 'cars'}
          {make && ` from ${make}`}
        </p>
      </Panel>

      <Panel title="Listings">
        <CarList cars={visibleCars} favouriteIds={favouriteIds} onToggleFavourite={toggleFavourite} />
      </Panel>

      <Panel title="Add a car">
        <AddCarForm makes={makes} onAdd={addCar} />
      </Panel>

      <Panel title="State lab">
        <StateLab />
      </Panel>

      <Panel title="Why keys matter">
        <KeyDemo />
      </Panel>
    </main>
  )
}

export default App
