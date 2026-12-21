import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  api,
  endSession,
  onSessionEnded,
  readRefreshToken,
  refreshSession,
  serverUnreachable,
  startSession,
} from '../api/client.js'
import { CurrentUserContext } from './CurrentUserContext.js'

const SIGNED_OUT = { status: 'signedOut', user: null }

function CurrentUserProvider({ children }) {
  const [session, setSession] = useState(() => (readRefreshToken() ? { status: 'restoring', user: null } : SIGNED_OUT))

  useEffect(() => onSessionEnded(() => setSession(SIGNED_OUT)), [])

  useEffect(() => {
    if (session.status !== 'restoring') return
    refreshSession()
      .then((data) => setSession({ status: 'signedIn', user: data.user }))
      .catch((error) => (serverUnreachable(error) ? setSession(SIGNED_OUT) : endSession()))
  }, [session.status])

  const signIn = useCallback(async (email, password) => {
    const { data } = await api.post('/session', { email, password })
    startSession(data)
    setSession({ status: 'signedIn', user: data.user })
  }, [])

  const signOut = useCallback(async () => {
    try {
      await api.delete('/session', { data: { refresh_token: readRefreshToken() } })
    } finally {
      endSession()
    }
  }, [])

  const value = useMemo(
    () => ({ ...session, isAdmin: session.user?.role === 'admin', signIn, signOut }),
    [session, signIn, signOut],
  )

  return <CurrentUserContext value={value}>{children}</CurrentUserContext>
}

export default CurrentUserProvider
