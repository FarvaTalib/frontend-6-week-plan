import axios from 'axios'
import { mockAdapter } from './mockAdapter.js'

const baseURL = import.meta.env.VITE_API_URL

export const usingMockApi = !baseURL

export const api = axios.create({
  baseURL,
  timeout: 10_000,
  headers: { Accept: 'application/json' },
  ...(usingMockApi && { adapter: mockAdapter }),
})

export function describeError(error) {
  if (error.response) return `The API answered ${error.response.status}.`
  if (error.code === 'ECONNABORTED') return 'The API took too long to answer.'
  return 'Could not reach the API. Is it running, and does it allow this origin (CORS)?'
}
