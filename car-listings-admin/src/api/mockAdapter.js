import { AxiosError, CanceledError } from 'axios'
import { cars as seedCars } from '../data/cars.js'
import { dealers as seedDealers } from '../data/dealers.js'

const tables = {
  cars: {
    rows: seedCars.map((car) => ({ ...car })),
    param: 'car',
    search: 'title',
    order: (a, b) => a.id - b.id,
    sorts: { 'price-asc': (a, b) => a.price - b.price || a.id - b.id, 'price-desc': (a, b) => b.price - a.price || a.id - b.id },
    filters: ['make'],
    unique: { vin: (vin) => vin?.trim().toUpperCase() },
  },
  dealers: {
    rows: seedDealers.map((dealer) => ({ ...dealer })),
    param: 'dealer',
    search: 'name',
    order: (a, b) => a.name.localeCompare(b.name),
    sorts: {},
    filters: [],
    unique: { email: (email) => email?.trim().toLowerCase(), licence_number: (number) => number?.trim() },
  },
}

function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(new CanceledError())
    })
  })
}

export async function mockAdapter(config) {
  const params = config.params ?? {}
  const respond = (status, data, headers = {}) => ({ data, status, statusText: String(status), headers, config, request: {} })
  const fail = (status, data = null) => {
    const code = status < 500 ? AxiosError.ERR_BAD_REQUEST : AxiosError.ERR_BAD_RESPONSE
    throw new AxiosError(`Request failed with status code ${status}`, code, config, {}, respond(status, data))
  }

  await wait(params.delay ? Number(params.delay) * 1000 : 400, config.signal)

  if (params.fail) fail(503)

  if (config.method === 'get' && config.url === '/cars/makes') {
    return respond(200, [...new Set(tables.cars.rows.map((car) => car.make))].toSorted())
  }

  const match = config.url.match(/^\/(cars|dealers)(?:\/(\d+))?$/)
  if (!match) fail(404)
  const table = tables[match[1]]
  const id = match[2] ? Number(match[2]) : null
  const existing = id ? table.rows.find((row) => row.id === id) : null
  if (id && !existing) fail(404)

  if (config.method === 'get') {
    if (existing) return respond(200, existing)
    const q = (params.q ?? '').toLowerCase()
    const matches = table.rows
      .filter((row) => row[table.search].toLowerCase().includes(q))
      .filter((row) => table.filters.every((field) => !params[field] || row[field] === params[field]))
      .toSorted(table.sorts[params.sort] ?? table.order)
    const perPage = params.per_page ? Math.min(Math.max(Number(params.per_page), 1), 50) : matches.length
    const start = (Math.max(Number(params.page) || 1, 1) - 1) * perPage
    return respond(200, matches.slice(start, start + perPage), { 'total-count': String(matches.length) })
  }

  if (config.method === 'delete' && existing) {
    table.rows.splice(table.rows.indexOf(existing), 1)
    return respond(204, '')
  }

  const attributes = { ...JSON.parse(config.data)[table.param] }
  const errors = {}
  for (const [field, normalize] of Object.entries(table.unique)) {
    if (!(field in attributes)) continue
    attributes[field] = normalize(attributes[field])
    if (table.rows.some((row) => row[field] === attributes[field] && row.id !== id)) errors[field] = ['has already been taken']
  }
  if (Object.keys(errors).length) fail(422, { errors })

  if (config.method === 'post' && !id) {
    const row = { ...attributes, id: Math.max(...table.rows.map((r) => r.id)) + 1 }
    table.rows.push(row)
    return respond(201, row)
  }
  if (config.method === 'patch' && existing) {
    Object.assign(existing, attributes)
    return respond(200, existing)
  }
  fail(404)
}
