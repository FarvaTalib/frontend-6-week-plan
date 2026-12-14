import { Link, useSearchParams } from 'react-router-dom'
import { useLocale } from '../hooks/useLocale.js'

function Pagination({ page, pageCount }) {
  const { t } = useLocale()
  const [searchParams] = useSearchParams()

  function linkTo(target) {
    const params = new URLSearchParams(searchParams)
    if (target > 1) params.set('page', target)
    else params.delete('page')
    return { search: params.toString() }
  }

  if (pageCount <= 1 && page <= 1) return null

  return (
    <nav className="pagination" aria-label={t('pagination.label')}>
      {page > 1 ? (
        <Link to={linkTo(Math.min(page - 1, pageCount))} rel="prev">
          {t('pagination.previous')}
        </Link>
      ) : (
        <span aria-disabled="true">{t('pagination.previous')}</span>
      )}
      <span>{t('pagination.status', { page, pages: pageCount })}</span>
      {page < pageCount ? (
        <Link to={linkTo(page + 1)} rel="next">
          {t('pagination.next')}
        </Link>
      ) : (
        <span aria-disabled="true">{t('pagination.next')}</span>
      )}
    </nav>
  )
}

export default Pagination
