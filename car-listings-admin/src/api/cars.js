import { api } from './client.js'

const page = new URLSearchParams(window.location.search)
const pageDelay = page.get('delay') ?? undefined
const pageFail = page.has('fail') ? 1 : undefined

export async function fetchCars(q, { signal, delay = pageDelay } = {}) {
  const { data } = await api.get('/cars', { params: { q: q || undefined, delay, fail: pageFail }, signal })
  return data
}

export async function fetchCar(id, { signal } = {}) {
  const { data } = await api.get(`/cars/${id}`, { params: { delay: pageDelay, fail: pageFail }, signal })
  return data
}

export async function createCar(car) {
  const { data } = await api.post('/cars', { car })
  return data
}

export async function updateCar(id, car) {
  const { data } = await api.patch(`/cars/${id}`, { car })
  return data
}
