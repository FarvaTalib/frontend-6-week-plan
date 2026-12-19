import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CurrentUserContext } from '../contexts/CurrentUserContext.js'
import { renderRoutes } from '../test/render.jsx'
import ProtectedRoute from './ProtectedRoute.jsx'

function LoginStub() {
  return <h1>Sign in</h1>
}

function renderAs(session, path = '/cars/table?page=2') {
  const value = { ...session, isAdmin: session.user?.role === 'admin', signIn: async () => {}, signOut: async () => {} }
  return renderRoutes(
    [
      { path: '/login', element: <LoginStub /> },
      { path: '/cars/table', element: <ProtectedRoute><h1>Cars table</h1></ProtectedRoute> },
    ],
    { path, wrap: (children) => <CurrentUserContext value={value}>{children}</CurrentUserContext> },
  )
}

describe('ProtectedRoute', () => {
  it('sends a signed-out user to /login and remembers where they were going', () => {
    const { router } = renderAs({ status: 'signedOut', user: null })

    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(router.state.location.state.from).toMatchObject({ pathname: '/cars/table', search: '?page=2' })
  })

  it('waits while the session is being restored', () => {
    renderAs({ status: 'restoring', user: null })

    expect(screen.getByText('Signing you back in…')).toBeInTheDocument()
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
  })

  it('renders the page for a signed-in user', () => {
    renderAs({ status: 'signedIn', user: { id: 2, name: 'Omar', role: 'viewer' } })

    expect(screen.getByRole('heading', { name: 'Cars table' })).toBeInTheDocument()
  })
})
