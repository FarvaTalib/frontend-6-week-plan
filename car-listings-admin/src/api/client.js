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

const REFRESH_KEY = 'car-listings-admin:refresh-token'
let accessToken = null
let refreshPromise = null
const sessionEndedListeners = new Set()

export function currentAccessToken() {
  return accessToken
}

export function readRefreshToken() {
  try {
    return localStorage.getItem(REFRESH_KEY)
  } catch {
    return null
  }
}

export function startSession({ access_token, refresh_token }) {
  accessToken = access_token
  try {
    localStorage.setItem(REFRESH_KEY, refresh_token)
  } catch {
    // the session still works until the page reloads
  }
}

export function endSession() {
  accessToken = null
  try {
    localStorage.removeItem(REFRESH_KEY)
  } catch {
    // nothing to remove
  }
  sessionEndedListeners.forEach((listener) => listener())
}

export function onSessionEnded(listener) {
  sessionEndedListeners.add(listener)
  return () => sessionEndedListeners.delete(listener)
}

export function serverUnreachable(error) {
  return Boolean(error.isAxiosError) && !error.response
}

function withRefreshLock(callback) {
  return navigator.locks ? navigator.locks.request('car-listings-admin:refresh', callback) : callback()
}

export function refreshSession() {
  refreshPromise ??= withRefreshLock(async () => {
    const refreshToken = readRefreshToken()
    if (!refreshToken) throw new Error('No refresh token')
    const { data } = await api.post('/session/refresh', { refresh_token: refreshToken })
    startSession(data)
    return data
  }).finally(() => {
    refreshPromise = null
  })
  return refreshPromise
}

api.interceptors.request.use((config) => {
  if (config.method === 'get') config.params = { ...simulate, ...config.params }
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    if (error.response?.status !== 401 || !original || original._retry || original.url.startsWith('/session')) {
      return Promise.reject(error)
    }
    original._retry = true
    try {
      await refreshSession()
    } catch (refreshError) {
      if (!serverUnreachable(refreshError)) endSession()
      return Promise.reject(error)
    }
    return api(original)
  },
)

export function describeError(error, t) {
  if (error.response?.status === 403) return t('auth.forbidden')
  if (error.response) return t('api.status', { status: error.response.status })
  if (error.code === 'ECONNABORTED') return t('api.timeout')
  return t('api.network')
}
