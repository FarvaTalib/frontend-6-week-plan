import { Navigate, useLocation } from 'react-router-dom'
import { useCurrentUser } from '../hooks/useCurrentUser.js'
import { useLocale } from '../hooks/useLocale.js'

function ProtectedRoute({ children }) {
  const { status } = useCurrentUser()
  const location = useLocation()
  const { t } = useLocale()

  if (status === 'restoring') return <p className="notice">{t('auth.restoring')}</p>
  if (status === 'signedOut') return <Navigate to="/login" replace state={{ from: location }} />
  return children
}

export default ProtectedRoute
