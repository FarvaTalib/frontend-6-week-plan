import { AxiosError, CanceledError } from 'axios'
import { cars as seedCars } from '../data/cars.js'
import { dealers as seedDealers } from '../data/dealers.js'

const tables = {
  cars: {
    rows: seedCars.map((car) => ({ ...car })),
    param: 'car',
    search: 'title',
    order: (a, b) => a.id - b.id,
    unique: { vin: (vin) => vin?.trim().toUpperCase() },
  },
  dealers: {
    rows: seedDealers.map((dealer) => ({ ...dealer })),
    param: 'dealer',
    search: 'name',
    order: (a, b) => a.name.localeCompare(b.name),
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
  const respond = (status, data) => ({ data, status, statusText: String(status), headers: {}, config, request: {} })
  const fail = (status, data = null) => {
    const code = status < 500 ? AxiosError.ERR_BAD_REQUEST : AxiosError.ERR_BAD_RESPONSE
    throw new AxiosError(`Request failed with status code ${status}`, code, config, {}, respond(status, data))
  }

  await wait(params.delay ? Number(params.delay) * 1000 : 400, config.signal)

  if (params.fail) fail(503)

  const match = config.url.match(/^\/(cars|dealers)(?:\/(\d+))?$/)
  if (!match) fail(404)
  const table = tables[match[1]]
  const id = match[2] ? Number(match[2]) : null
  const existing = id ? table.rows.find((row) => row.id === id) : null
  if (id && !existing) fail(404)

  if (config.method === 'get') {
    if (existing) return respond(200, existing)
    const q = (params.q ?? '').toLowerCase()
    return respond(200, table.rows.filter((row) => row[table.search].toLowerCase().includes(q)).toSorted(table.order))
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
