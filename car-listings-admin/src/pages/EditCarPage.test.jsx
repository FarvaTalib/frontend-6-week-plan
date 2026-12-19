import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API, server } from '../test/server.js'
import { renderRoutes } from '../test/render.jsx'
import EditCarPage from './EditCarPage.jsx'

const sportage = { id: 9, title: '2016 Kia Sportage', make: 'Kia', body: 'SUV', km: 76200, price: 197500, location: 'Sharjah', vin: 'KNDPB3AC5G7000009' }

describe('EditCarPage', () => {
  it('shows a Rails 422 on the VIN field and stays on the form', async () => {
    const user = userEvent.setup()
    let sentBody
    server.use(
      http.get(`${API}/cars/9`, () => HttpResponse.json(sportage)),
      http.patch(`${API}/cars/9`, async ({ request }) => {
        sentBody = await request.json()
        return HttpResponse.json({ errors: { vin: ['has already been taken'] } }, { status: 422 })
      }),
    )
    const { router } = renderRoutes(
      [
        { path: '/cars/:id/edit', element: <EditCarPage /> },
        { path: '/cars/:id', element: <h1>Car page</h1> },
      ],
      { path: '/cars/9/edit' },
    )

    const vin = await screen.findByRole('textbox', { name: 'VIN' })
    expect(screen.getByRole('heading', { name: 'Edit 2016 Kia Sportage' })).toBeInTheDocument()

    await user.clear(vin)
    await user.type(vin, '2HKRW2H50NH600001')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('VIN has already been taken.')).toBeInTheDocument()
    expect(vin).toHaveAttribute('aria-invalid', 'true')
    expect(vin).toHaveAccessibleDescription('VIN has already been taken.')
    expect(vin).toHaveFocus()
    expect(sentBody.car).toMatchObject({ vin: '2HKRW2H50NH600001', price: 197500 })
    expect(router.state.location.pathname).toBe('/cars/9/edit')
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled()
  })
})
