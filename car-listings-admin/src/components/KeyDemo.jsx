import { useState } from 'react'

const startingCars = [
  { id: 'a', title: '2022 Honda CR-V' },
  { id: 'b', title: '2020 Toyota Land Cruiser' },
  { id: 'c', title: '2017 Toyota Camry' },
]

function NoteRow({ car }) {
  return (
    <li className="note-row">
      <span>{car.title}</span>
      <input aria-label={`Note for ${car.title}`} placeholder="Type a note" />
    </li>
  )
}

function KeyDemo() {
  const [cars, setCars] = useState(startingCars)

  return (
    <>
      <p>Type a different note in each row, then remove the first car.</p>
      <div className="key-demo">
        <div>
          <h3>
            <code>key={'{index}'}</code>
          </h3>
          <ul>
            {cars.map((car, index) => (
              <NoteRow key={index} car={car} />
            ))}
          </ul>
        </div>
        <div>
          <h3>
            <code>key={'{car.id}'}</code>
          </h3>
          <ul>
            {cars.map((car) => (
              <NoteRow key={car.id} car={car} />
            ))}
          </ul>
        </div>
      </div>
      <div className="actions">
        <button type="button" onClick={() => setCars(cars.slice(1))} disabled={cars.length === 0}>
          Remove first car
        </button>
        <button type="button" onClick={() => setCars(startingCars)}>
          Reset
        </button>
      </div>
    </>
  )
}

export default KeyDemo
