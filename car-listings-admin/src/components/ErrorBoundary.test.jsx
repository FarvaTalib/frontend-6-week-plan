import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ErrorBoundary from './ErrorBoundary.jsx'

let shouldThrow = true

function Bomb() {
  if (shouldThrow) throw new Error('Could not render car 3')
  return <p>Table is back</p>
}

const fallback = ({ error, reset }) => (
  <div role="alert">
    <p>{error.message}</p>
    <button type="button" onClick={reset}>
      Try again
    </button>
  </div>
)

describe('ErrorBoundary', () => {
  beforeEach(() => {
    shouldThrow = true
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => vi.restoreAllMocks())

  it('shows the fallback instead of crashing, and recovers on Try again', async () => {
    const user = userEvent.setup()
    const onError = vi.fn()
    render(
      <>
        <h1>All cars</h1>
        <ErrorBoundary fallback={fallback} onError={onError}>
          <Bomb />
        </ErrorBoundary>
      </>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Could not render car 3')
    expect(screen.getByRole('heading', { name: 'All cars' })).toBeInTheDocument()
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'Could not render car 3' }), expect.any(String))

    shouldThrow = false
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('Table is back')).toBeInTheDocument()
  })

  it('clears the error when the resetKey changes', () => {
    const { rerender } = render(
      <ErrorBoundary fallback={fallback} resetKey="boom">
        <Bomb />
      </ErrorBoundary>,
    )
    expect(screen.getByRole('alert')).toBeInTheDocument()

    shouldThrow = false
    rerender(
      <ErrorBoundary fallback={fallback} resetKey="">
        <Bomb />
      </ErrorBoundary>,
    )
    expect(screen.getByText('Table is back')).toBeInTheDocument()
  })
})
