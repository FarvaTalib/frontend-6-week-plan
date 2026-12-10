import { AxiosError, CanceledError } from 'axios'
import { cars as seedCars } from '../data/cars.js'

const db = [...seedCars]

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

  await wait(params.delay ? Number(params.delay) * 1000 : 400, config.signal)

  if (params.fail) {
    throw new AxiosError('Request failed with status code 503', AxiosError.ERR_BAD_RESPONSE, config, {}, respond(503, null))
  }
  if (config.method === 'get' && config.url === '/cars') {
    const q = (params.q ?? '').toLowerCase()
    return respond(200, db.filter((car) => car.title.toLowerCase().includes(q)))
  }
  if (config.method === 'post' && config.url === '/cars') {
    const car = { ...JSON.parse(config.data).car, id: db.length + 1 }
    db.push(car)
    return respond(201, car)
  }
  throw new AxiosError('Request failed with status code 404', AxiosError.ERR_BAD_REQUEST, config, {}, respond(404, null))
}
