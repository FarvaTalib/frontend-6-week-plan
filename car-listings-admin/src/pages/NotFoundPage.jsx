import { Link } from 'react-router-dom'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { useLocale } from '../hooks/useLocale.js'

function NotFoundPage() {
  const { t } = useLocale()
  useDocumentTitle(t('notFound.title'))

  return (
    <>
      <h1>{t('notFound.title')}</h1>
      <p>{t('notFound.body')}</p>
      <Link to="/cars">{t('notFound.link')}</Link>
    </>
  )
}

export default NotFoundPage
