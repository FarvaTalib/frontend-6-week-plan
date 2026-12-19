import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoutes } from '../test/render.jsx'
import CarCard from './CarCard.jsx'

const car = { id: 7, title: '2021 Mazda Mazda 2', make: 'Mazda', body: 'Hatchback', km: 50700, price: 87500, location: 'Abu Dhabi' }

describe('CarCard', () => {
  it('shows the car and links to its page', () => {
    renderRoutes([{ path: '/', element: <CarCard car={car} /> }])

    expect(screen.getByRole('link', { name: '2021 Mazda Mazda 2' })).toHaveAttribute('href', '/cars/7')
    expect(screen.getByText(/87,500/)).toBeInTheDocument()
    expect(screen.getByText('Abu Dhabi')).toBeInTheDocument()
  })

  it('saves and unsaves the car with the heart button', async () => {
    const user = userEvent.setup()
    const { store } = renderRoutes([{ path: '/', element: <CarCard car={car} /> }])
    const heart = screen.getByRole('button', { name: 'Save 2021 Mazda Mazda 2' })

    expect(heart).toHaveAttribute('aria-pressed', 'false')
    await user.click(heart)
    expect(heart).toHaveAttribute('aria-pressed', 'true')
    expect(store.getState().favourites.ids).toEqual([7])
    await user.click(heart)
    expect(heart).toHaveAttribute('aria-pressed', 'false')
  })
})
