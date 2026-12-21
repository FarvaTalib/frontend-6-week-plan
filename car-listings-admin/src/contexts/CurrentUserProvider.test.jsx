import { render, screen } from '@testing-library/react'
import { HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import { useCurrentUser } from '../hooks/useCurrentUser.js'
import { API, server } from '../test/server.js'
import CurrentUserProvider from './CurrentUserProvider.jsx'

const REFRESH_KEY = 'car-listings-admin:refresh-token'

function Status() {
  const { status } = useCurrentUser()
  return <p>{status}</p>
}

function restoreWith(handler) {
  localStorage.setItem(REFRESH_KEY, 'stored-token')
  server.use(http.post(`${API}/session/refresh`, handler))
  render(
    <CurrentUserProvider>
      <Status />
    </CurrentUserProvider>,
  )
}

describe('CurrentUserProvider restoring a session', () => {
  it('keeps the refresh token when the API cannot be reached', async () => {
    restoreWith(() => HttpResponse.error())

    expect(await screen.findByText('signedOut')).toBeInTheDocument()
    expect(localStorage.getItem(REFRESH_KEY)).toBe('stored-token')
  })

  it('drops the refresh token when the API rejects it', async () => {
    restoreWith(() => HttpResponse.json({ error: 'unauthorized' }, { status: 401 }))

    expect(await screen.findByText('signedOut')).toBeInTheDocument()
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull()
  })
})
