import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { CurrentUserContext } from '../contexts/CurrentUserContext.js'
import { API, server } from '../test/server.js'
import { renderRoutes } from '../test/render.jsx'
import CarsTablePage from './CarsTablePage.jsx'

vi.mock('../api/live.js', () => ({ subscribeToCarChanges: () => () => {} }))

const older = { id: 1, title: '2019 Kia Rio', make: 'Kia', body: 'Sedan', km: 50000, price: 40000, location: 'Dubai', vin: 'KNADM4A30K6000001', created_at: '2026-12-14T08:00:00Z' }
const newer = { id: 2, title: '2021 Kia Seltos', make: 'Kia', body: 'SUV', km: 20000, price: 80000, location: 'Dubai', vin: 'KNDEU2A20M7000002', created_at: '2026-12-18T08:00:00Z' }

describe('CarsTablePage', () => {
  it('sorts by Listed date through the URL and the API', async () => {
    const user = userEvent.setup()
    const sorts = []
    server.use(
      http.get(`${API}/cars/makes`, () => HttpResponse.json(['Kia'])),
      http.get(`${API}/cars`, ({ request }) => {
        const sort = new URL(request.url).searchParams.get('sort') ?? ''
        sorts.push(sort)
        const rows = sort === 'created_at-desc' ? [newer, older] : [older, newer]
        return HttpResponse.json(rows, { headers: { 'Total-Count': '2' } })
      }),
    )
    const viewer = { user: { name: 'Omar', role: 'viewer' }, isAdmin: false }
    const { router } = renderRoutes([{ path: '/cars/table', element: <CarsTablePage /> }], {
      path: '/cars/table?page=2',
      wrap: (children) => <CurrentUserContext value={viewer}>{children}</CurrentUserContext>,
    })
    const firstTitle = () => within(screen.getAllByRole('row')[1]).getByRole('link').textContent

    const listed = await screen.findByRole('columnheader', { name: /Listed/ })
    await screen.findByText('2019 Kia Rio')

    await user.click(listed)
    await vi.waitFor(() => expect(router.state.location.search).toBe('?sort=created_at-desc'))
    await vi.waitFor(() => expect(firstTitle()).toBe('2021 Kia Seltos'))
    expect(listed).toHaveAttribute('aria-sort', 'descending')

    await user.click(listed)
    await vi.waitFor(() => expect(router.state.location.search).toBe('?sort=created_at-asc'))
    await vi.waitFor(() => expect(firstTitle()).toBe('2019 Kia Rio'))
    expect(listed).toHaveAttribute('aria-sort', 'ascending')
    expect(sorts).toEqual(['', 'created_at-desc', 'created_at-asc'])
  })

  it('filters by body from the URL, survives a reload and resets the page', async () => {
    const user = userEvent.setup()
    const requests = []
    server.use(
      http.get(`${API}/cars/makes`, () => HttpResponse.json(['Kia'])),
      http.get(`${API}/cars`, ({ request }) => {
        const params = new URL(request.url).searchParams
        requests.push(Object.fromEntries(params))
        const rows = [older, newer].filter((car) => !params.get('body') || car.body === params.get('body'))
        return HttpResponse.json(rows, { headers: { 'Total-Count': String(rows.length) } })
      }),
    )
    const viewer = { user: { name: 'Omar', role: 'viewer' }, isAdmin: false }
    const { router } = renderRoutes([{ path: '/cars/table', element: <CarsTablePage /> }], {
      path: '/cars/table?body=SUV&page=2',
      wrap: (children) => <CurrentUserContext value={viewer}>{children}</CurrentUserContext>,
    })

    await screen.findByText('2021 Kia Seltos')
    expect(screen.queryByText('2019 Kia Rio')).not.toBeInTheDocument()
    expect(requests[0]).toMatchObject({ body: 'SUV', page: '2' })

    await user.click(screen.getByRole('combobox', { name: 'Body' }))
    await user.click(await screen.findByTitle('Sedan'))
    await vi.waitFor(() => expect(router.state.location.search).toBe('?body=Sedan'))
    await screen.findByText('2019 Kia Rio')
    expect(screen.queryByText('2021 Kia Seltos')).not.toBeInTheDocument()
    expect(requests.at(-1)).toMatchObject({ body: 'Sedan', page: '1' })
  })
})
