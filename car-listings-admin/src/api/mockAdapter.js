import { AxiosError, CanceledError } from 'axios'
import { cars as seedCars } from '../data/cars.js'

const db = seedCars.map((car) => ({ ...car }))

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

  const match = config.url.match(/^\/cars(?:\/(\d+))?$/)
  if (!match) fail(404)
  const id = match[1] ? Number(match[1]) : null
  const existing = id ? db.find((car) => car.id === id) : null
  if (id && !existing) fail(404)

  if (config.method === 'get') {
    if (existing) return respond(200, existing)
    const q = (params.q ?? '').toLowerCase()
    return respond(200, db.filter((car) => car.title.toLowerCase().includes(q)))
  }

  const attributes = JSON.parse(config.data).car
  const vin = attributes.vin?.trim().toUpperCase()
  if (vin && db.some((car) => car.vin === vin && car.id !== id)) {
    fail(422, { errors: { vin: ['has already been taken'] } })
  }

  if (config.method === 'post' && !id) {
    const car = { ...attributes, vin, id: Math.max(...db.map((c) => c.id)) + 1 }
    db.push(car)
    return respond(201, car)
  }
  if (config.method === 'patch' && existing) {
    Object.assign(existing, attributes, { vin })
    return respond(200, existing)
  }
  fail(404)
}
