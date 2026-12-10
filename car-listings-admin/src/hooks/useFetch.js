import axios from 'axios'
import { useEffect, useReducer, useState } from 'react'
import { api } from '../api/client.js'

const initialState = { status: 'loading', data: undefined, error: null }

function fetchReducer(state, action) {
  switch (action.type) {
    case 'started':
      return { ...state, status: 'loading', error: null }
    case 'succeeded':
      return { status: 'success', data: action.data, error: null }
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

  useEffect(() => {
    const controller = new AbortController()
    dispatch({ type: 'started' })
    api
      .get(path, { params: Object.fromEntries(new URLSearchParams(query)), signal: controller.signal })
      .then(({ data }) => dispatch({ type: 'succeeded', data }))
      .catch((error) => {
        if (!axios.isCancel(error)) dispatch({ type: 'failed', error })
      })
    return () => controller.abort()
  }, [path, query, attempt])

  return { ...state, retry: () => setAttempt((n) => n + 1) }
}
