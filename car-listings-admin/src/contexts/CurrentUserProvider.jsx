import { useEffect, useMemo, useState } from 'react'
import { CurrentUserContext } from './CurrentUserContext.js'

const USER_KEY = 'car-listings-admin:user'
const USERS = [
  { id: 1, name: 'Sara', role: 'admin' },
  { id: 2, name: 'Omar', role: 'viewer' },
]

function readUserId() {
  try {
    return Number(localStorage.getItem(USER_KEY)) || USERS[0].id
  } catch {
    return USERS[0].id
  }
}

function CurrentUserProvider({ children }) {
  const [userId, setUserId] = useState(readUserId)

  useEffect(() => {
    localStorage.setItem(USER_KEY, String(userId))
  }, [userId])

  const value = useMemo(() => {
    const user = USERS.find((candidate) => candidate.id === userId) ?? USERS[0]
    return { user, users: USERS, isAdmin: user.role === 'admin', switchUser: setUserId }
  }, [userId])

  return <CurrentUserContext value={value}>{children}</CurrentUserContext>
}

export default CurrentUserProvider
