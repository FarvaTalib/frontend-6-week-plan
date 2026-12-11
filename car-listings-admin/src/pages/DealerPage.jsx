import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { describeError } from '../api/client.js'
import DeleteDealerButton from '../components/DeleteDealerButton.jsx'
import { useCurrentUser } from '../hooks/useCurrentUser.js'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { useFetch } from '../hooks/useFetch.js'
import { useLocale } from '../hooks/useLocale.js'

function DealerPage() {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { reloadDealers, search } = useOutletContext()
  const { t } = useLocale()
  const { isAdmin } = useCurrentUser()
  const [flash] = useState(location.state?.flash)
  const { status, data: dealer, error, retry } = useFetch(`/dealers/${id}`)
  const notFound = status === 'error' && error.response?.status === 404

  useDocumentTitle(status === 'success' ? dealer.name : t('dealer.fallbackTitle'))

  useEffect(() => {
    if (location.state?.flash) navigate(location.pathname + location.search, { replace: true, state: null })
  }, [location.state, location.pathname, location.search, navigate])

  function handleDeleted() {
    reloadDealers()
    navigate({ pathname: '/dealers', search }, { replace: true, state: { flash: t('dealer.deleted', { name: dealer.name }) } })
  }

  if (status === 'loading') return <p className="notice">{t('dealer.loading')}</p>

  if (notFound) {
    return (
      <>
        <h2>{t('dealer.notFound')}</h2>
        <p>{t('dealer.notFoundBody', { id })}</p>
      </>
    )
  }

  if (status === 'error') {
    return (
      <div className="notice notice--error" role="alert">
        <p>{describeError(error, t)}</p>
        <button type="button" onClick={retry}>
          {t('common.tryAgain')}
        </button>
      </div>
    )
  }

  return (
    <article>
      <h2>{dealer.name}</h2>
      {flash && (
        <p className="flash" role="status">
          {flash}
        </p>
      )}
      <dl className="car-detail__specs">
        <dt>{t('field.city')}</dt>
        <dd>{dealer.city}</dd>
        <dt>{t('field.email')}</dt>
        <dd>
          <a href={`mailto:${dealer.email}`}>{dealer.email}</a>
        </dd>
        <dt>{t('field.phone')}</dt>
        <dd dir="ltr">{dealer.phone}</dd>
        <dt>{t('field.licence_number')}</dt>
        <dd dir="ltr">{dealer.licence_number}</dd>
      </dl>
      {isAdmin && (
        <div className="actions">
          <Link className="button" to={{ pathname: 'edit', search }}>
            {t('dealer.edit')}
          </Link>
          <DeleteDealerButton key={dealer.id} dealer={dealer} onDeleted={handleDeleted} />
        </div>
      )}
    </article>
  )
}

export default DealerPage
