import axios from 'axios'
import { mockAdapter } from './mockAdapter.js'

const baseURL = import.meta.env.VITE_API_URL
const page = new URLSearchParams(window.location.search)
const simulate = { delay: page.get('delay') ?? undefined, fail: page.has('fail') ? 1 : undefined }

export const usingMockApi = !baseURL

export const api = axios.create({
  baseURL,
  timeout: 10_000,
  headers: { Accept: 'application/json' },
  ...(usingMockApi && { adapter: mockAdapter }),
})

api.interceptors.request.use((config) => {
  if (config.method === 'get') config.params = { ...simulate, ...config.params }
  return config
})

export function describeError(error, t) {
  if (error.response) return t('api.status', { status: error.response.status })
  if (error.code === 'ECONNABORTED') return t('api.timeout')
  return t('api.network')
}
