import axios from 'axios'
import { useEffect, useReducer, useState } from 'react'
import { api } from '../api/client.js'

const initialState = { key: null, status: 'loading', data: undefined, error: null }

function fetchReducer(state, action) {
  switch (action.type) {
    case 'started':
      return { ...state, key: action.key, status: 'loading', error: null }
    case 'succeeded':
      return { key: action.key, status: 'success', data: action.data, error: null }
    case 'failed':
      return { ...state, status: 'error', error: action.error }
    default:
      throw new Error(`Unknown action: ${action.type}`)
  }
}

export function useFetch(path, params = {}) {
  const [state, dispatch] = useReducer(fetchReducer, initialState)
  const [attempt, setAttempt] = useState(0)
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value)).toString()
  const key = `${path}?${query}`

  useEffect(() => {
    const controller = new AbortController()
    dispatch({ type: 'started', key: `${path}?${query}` })
    api
      .get(path, { params: Object.fromEntries(new URLSearchParams(query)), signal: controller.signal })
      .then(({ data }) => dispatch({ type: 'succeeded', key: `${path}?${query}`, data }))
      .catch((error) => {
        if (!axios.isCancel(error)) dispatch({ type: 'failed', error })
      })
    return () => controller.abort()
  }, [path, query, attempt])

  const status = state.key === key ? state.status : 'loading'

  return { ...state, status, retry: () => setAttempt((n) => n + 1) }
}
