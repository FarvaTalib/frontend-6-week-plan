import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { useLocale } from '../hooks/useLocale.js'

function DealersIndexPage() {
  const { t } = useLocale()
  const location = useLocation()
  const navigate = useNavigate()
  const [flash] = useState(location.state?.flash)
  useDocumentTitle(t('dealers.title'))

  useEffect(() => {
    if (location.state?.flash) navigate(location.pathname + location.search, { replace: true, state: null })
  }, [location.state, location.pathname, location.search, navigate])

  return (
    <>
      {flash && (
        <p className="flash" role="status">
          {flash}
        </p>
      )}
      <p className="empty">{t('dealers.choose')}</p>
    </>
  )
}

export default DealersIndexPage
