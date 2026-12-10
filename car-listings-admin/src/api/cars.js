import { api } from './client.js'

export async function fetchCars(q, { signal, delay }) {
  const { data } = await api.get('/cars', { params: { q, delay }, signal })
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
