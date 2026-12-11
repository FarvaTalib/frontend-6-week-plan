import { api } from './client.js'

export async function updateDealer(id, dealer) {
  const { data } = await api.patch(`/dealers/${id}`, { dealer })
  return data
}

export async function deleteDealer(id) {
  await api.delete(`/dealers/${id}`)
}
