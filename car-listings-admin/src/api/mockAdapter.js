import { AxiosError, CanceledError } from 'axios'
import { listedAt, makeBulkCars } from '../data/bulkCars.js'
import { cars as seedCars } from '../data/cars.js'
import { dealers as seedDealers } from '../data/dealers.js'

const tables = {
  cars: {
    rows: [...seedCars.map((car) => ({ ...car, created_at: listedAt(car.id) })), ...makeBulkCars(seedCars.length + 1, 5000 - seedCars.length)],
    param: 'car',
    search: 'title',
    order: (a, b) => a.id - b.id,
    sorts: {
      'price-asc': (a, b) => a.price - b.price || a.id - b.id,
      'price-desc': (a, b) => b.price - a.price || a.id - b.id,
      'km-asc': (a, b) => a.km - b.km || a.id - b.id,
      'km-desc': (a, b) => b.km - a.km || a.id - b.id,
      'created_at-asc': (a, b) => a.created_at.localeCompare(b.created_at) || a.id - b.id,
      'created_at-desc': (a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id,
    },
    filters: ['make', 'body'],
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

const users = [
  { id: 1, name: 'Sara', email: 'sara@example.com', role: 'admin', password: 'demo-password' },
  { id: 2, name: 'Omar', email: 'omar@example.com', role: 'viewer', password: 'demo-password' },
]
const ACCESS_TTL_SECONDS = 20
const REFRESH_STORE_KEY = 'car-listings-admin:mock-refresh-tokens'

function readRefreshStore() {
  try {
    return JSON.parse(localStorage.getItem(REFRESH_STORE_KEY)) ?? {}
  } catch {
    return {}
  }
}

function writeRefreshStore(store) {
  try {
    localStorage.setItem(REFRESH_STORE_KEY, JSON.stringify(store))
  } catch {
    // the mock forgets refresh tokens on reload
  }
}

function issueTokens(user) {
  const refreshToken = `mock-refresh.${crypto.randomUUID()}`
  writeRefreshStore({ ...readRefreshStore(), [refreshToken]: user.id })
  const { password: _password, email: _email, ...sessionUser } = user
  return {
    access_token: `mock-access.${user.id}.${Date.now() + ACCESS_TTL_SECONDS * 1000}`,
    expires_in: ACCESS_TTL_SECONDS,
    refresh_token: refreshToken,
    user: sessionUser,
  }
}

function revokeRefreshToken(token) {
  const store = readRefreshStore()
  const userId = store[token]
  delete store[token]
  writeRefreshStore(store)
  return userId
}

function userFromAccessToken(header) {
  const [, userId, expiresAt] = String(header ?? '').match(/^Bearer mock-access\.(\d+)\.(\d+)$/) ?? []
  if (!userId) return { error: 'unauthorized' }
  if (Number(expiresAt) < Date.now()) return { error: 'token_expired' }
  return { user: users.find((user) => user.id === Number(userId)) }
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

export const MOCK_CHANNEL = 'car-listings-admin:cars'
let liveChannel = null

function applyRemoteChange({ action, id, row }) {
  const rows = tables.cars.rows
  const index = rows.findIndex((car) => car.id === id)
  if (action === 'destroyed') {
    if (index >= 0) rows.splice(index, 1)
  } else if (index >= 0) {
    rows[index] = row
  } else {
    rows.push(row)
  }
}

function announce(table, action, row) {
  if (table === tables.cars) liveChannel.postMessage({ action, id: row.id, row })
}

export async function mockAdapter(config) {
  if (!liveChannel) {
    liveChannel = new BroadcastChannel(MOCK_CHANNEL)
    liveChannel.onmessage = (event) => applyRemoteChange(event.data)
  }
  const params = config.params ?? {}
  const respond = (status, data, headers = {}) => ({ data: structuredClone(data), status, statusText: String(status), headers, config, request: {} })
  const fail = (status, data = null) => {
    const code = status < 500 ? AxiosError.ERR_BAD_REQUEST : AxiosError.ERR_BAD_RESPONSE
    throw new AxiosError(`Request failed with status code ${status}`, code, config, {}, respond(status, data))
  }

  await wait(params.delay ? Number(params.delay) * 1000 : 400, config.signal)

  if (params.fail) fail(503)

  const body = typeof config.data === 'string' && config.data ? JSON.parse(config.data) : {}

  if (config.url === '/session' && config.method === 'post') {
    const user = users.find((candidate) => candidate.email === String(body.email ?? '').trim().toLowerCase())
    if (!user || user.password !== body.password) fail(401, { error: 'invalid_credentials' })
    return respond(201, issueTokens(user))
  }
  if (config.url === '/session/refresh' && config.method === 'post') {
    const userId = revokeRefreshToken(body.refresh_token)
    const user = users.find((candidate) => candidate.id === userId)
    if (!user) fail(401, { error: 'invalid_refresh_token' })
    return respond(200, issueTokens(user))
  }
  if (config.url === '/session' && config.method === 'delete') {
    revokeRefreshToken(body.refresh_token)
    return respond(204, '')
  }

  const { user, error } = userFromAccessToken(config.headers?.Authorization)
  if (!user) fail(401, { error })
  if (config.method !== 'get' && user.role !== 'admin') fail(403, { error: 'forbidden' })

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
    announce(table, 'destroyed', existing)
    return respond(204, '')
  }

  const attributes = { ...body[table.param] }
  const errors = {}
  for (const [field, normalize] of Object.entries(table.unique)) {
    if (!(field in attributes)) continue
    attributes[field] = normalize(attributes[field])
    if (table.rows.some((row) => row[field] === attributes[field] && row.id !== id)) errors[field] = ['has already been taken']
  }
  if (Object.keys(errors).length) fail(422, { errors })

  if (config.method === 'post' && !id) {
    const row = { ...attributes, id: Math.max(...table.rows.map((r) => r.id)) + 1, created_at: new Date().toISOString() }
    table.rows.push(row)
    announce(table, 'created', row)
    return respond(201, row)
  }
  if (config.method === 'patch' && existing) {
    Object.assign(existing, attributes)
    announce(table, 'updated', existing)
    return respond(200, existing)
  }
  fail(404)
}
