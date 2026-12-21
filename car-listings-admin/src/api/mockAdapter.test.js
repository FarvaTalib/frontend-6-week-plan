import { describe, expect, it } from 'vitest'
import { mockAdapter } from './mockAdapter.js'

async function listCars(sort) {
  const session = await mockAdapter({ url: '/session', method: 'post', data: JSON.stringify({ email: 'omar@example.com', password: 'demo-password' }) })
  const headers = { Authorization: `Bearer ${session.data.access_token}` }
  const { data } = await mockAdapter({ url: '/cars', method: 'get', headers, params: { sort, per_page: 50, delay: '0' } })
  return data
}

describe('mockAdapter Listed sort', () => {
  it('orders cars by created_at in both directions', async () => {
    const descending = await listCars('created_at-desc')
    const ascending = await listCars('created_at-asc')
    const isOrdered = (rows, direction) =>
      rows.every((row, i) => i === 0 || direction * (row.created_at.localeCompare(rows[i - 1].created_at) || row.id - rows[i - 1].id) > 0)

    expect(isOrdered(descending, -1)).toBe(true)
    expect(isOrdered(ascending, 1)).toBe(true)
    expect(descending[0].created_at > ascending[0].created_at).toBe(true)
  })
})
