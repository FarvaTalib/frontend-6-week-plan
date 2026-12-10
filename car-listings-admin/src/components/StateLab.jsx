import { useRef, useState } from 'react'

function StateLab() {
  const [count, setCount] = useState(0)
  const [makes, setMakes] = useState(['Honda', 'Toyota'])
  const clicks = useRef(0)
  const [shownClicks, setShownClicks] = useState(0)

  function addThreeWithValue() {
    setCount(count + 1)
    setCount(count + 1)
    setCount(count + 1)
  }

  function addThreeWithUpdater() {
    setCount((c) => c + 1)
    setCount((c) => c + 1)
    setCount((c) => c + 1)
  }

  function pushAndSet() {
    makes.push(`Kia ${makes.length + 1}`)
    setMakes(makes)
  }

  function spreadAndSet() {
    setMakes([...makes, `Nissan ${makes.length + 1}`])
  }

  return (
    <div className="state-lab">
      <div>
        <h3>State as a snapshot</h3>
        <p>
          Count: <output>{count}</output>
        </p>
        <div className="actions">
          <button type="button" onClick={addThreeWithValue}>
            setCount(count + 1) ×3
          </button>
          <button type="button" onClick={addThreeWithUpdater}>
            setCount(c =&gt; c + 1) ×3
          </button>
          <button type="button" onClick={() => setCount(0)}>
            Reset
          </button>
        </div>
      </div>

      <div>
        <h3>Mutating vs. copying an array</h3>
        <ul className="state-lab__list">
          {makes.map((make) => (
            <li key={make}>{make}</li>
          ))}
        </ul>
        <div className="actions">
          <button type="button" onClick={pushAndSet}>
            push, then setMakes(makes)
          </button>
          <button type="button" onClick={spreadAndSet}>
            setMakes([...makes, new])
          </button>
        </div>
      </div>

      <div>
        <h3>useRef vs. useState</h3>
        <p>
          Clicks counted in a ref: <output>{shownClicks}</output> shown
        </p>
        <div className="actions">
          <button type="button" onClick={() => (clicks.current += 1)}>
            ref.current += 1
          </button>
          <button type="button" onClick={() => setShownClicks(clicks.current)}>
            Show the ref
          </button>
        </div>
      </div>
    </div>
  )
}

export default StateLab
