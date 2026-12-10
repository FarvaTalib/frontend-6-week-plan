import { createContext, memo, useContext, useState } from 'react'

const TickContext = createContext(null)

function Consumer({ label }) {
  const { tick } = useContext(TickContext)
  console.log(`[context lab] render ${label}`)
  return (
    <li>
      {label}: tick {tick}
    </li>
  )
}

function Plain({ label }) {
  console.log(`[context lab] render ${label}`)
  return <li>{label}</li>
}

const MemoConsumer = memo(Consumer)
const MemoPlain = memo(Plain)

function BumpButton() {
  const { setTick } = useContext(TickContext)
  return (
    <button type="button" onClick={() => setTick((n) => n + 1)}>
      Bump tick
    </button>
  )
}

function InlineParent() {
  const [tick, setTick] = useState(0)
  console.log('[context lab] render A: parent with the state')

  return (
    <TickContext value={{ tick, setTick }}>
      <BumpButton />
      <ul>
        <Consumer label="A: consumer" />
        <MemoConsumer label="A: memo consumer" />
        <Plain label="A: plain child" />
        <MemoPlain label="A: memo plain child" />
      </ul>
    </TickContext>
  )
}

function TickProvider({ children }) {
  const [tick, setTick] = useState(0)
  console.log('[context lab] render B: provider with the state')

  return <TickContext value={{ tick, setTick }}>{children}</TickContext>
}

function ContextLab() {
  return (
    <div className="effect-lab">
      <div>
        <h3>A. State in the parent, children written inline</h3>
        <InlineParent />
      </div>
      <div>
        <h3>B. Provider component, children passed in</h3>
        <TickProvider>
          <BumpButton />
          <ul>
            <Consumer label="B: consumer" />
            <Plain label="B: plain child" />
          </ul>
        </TickProvider>
      </div>
      <p>Open the console, then click Bump tick in each box and compare which components rendered.</p>
    </div>
  )
}

export default ContextLab
