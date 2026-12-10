import { useCurrentUser } from '../hooks/useCurrentUser.js'
import { useLocale } from '../hooks/useLocale.js'

function RequireAdmin({ children }) {
  const { isAdmin } = useCurrentUser()
  const { t } = useLocale()

  if (isAdmin) return children

  return (
    <>
      <h1>{t('auth.adminOnly')}</h1>
      <p>{t('auth.adminOnlyHint')}</p>
    </>
  )
}

export default RequireAdmin
