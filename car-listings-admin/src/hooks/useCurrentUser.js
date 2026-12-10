import { useContext } from 'react'
import { CurrentUserContext } from '../contexts/CurrentUserContext.js'

export function useCurrentUser() {
  const value = useContext(CurrentUserContext)
  if (!value) throw new Error('useCurrentUser must be used inside <CurrentUserProvider>')
  return value
}
