import { useState } from 'react'
import './App.css'
import { cars } from './data/cars.js'
import CarList from './components/CarList.jsx'
import KeyDemo from './components/KeyDemo.jsx'
import MakeFilter from './components/MakeFilter.jsx'
import Panel from './components/Panel.jsx'

const makes = [...new Set(cars.map((car) => car.make))].toSorted()

function App() {
  const [make, setMake] = useState('')
  const visibleCars = make ? cars.filter((car) => car.make === make) : cars

  return (
    <main className="admin">
      <h1>Car Listings Admin</h1>

      <Panel title="Filters">
        <MakeFilter makes={makes} value={make} onChange={setMake} />
        <p role="status">
          {visibleCars.length} {visibleCars.length === 1 ? 'car' : 'cars'}
          {make && ` from ${make}`}
        </p>
      </Panel>

      <Panel title="Listings">
        <CarList cars={visibleCars} />
      </Panel>

      <Panel title="Why keys matter">
        <KeyDemo />
      </Panel>
    </main>
  )
}

export default App
