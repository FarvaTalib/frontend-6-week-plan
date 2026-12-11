import { useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { describeError } from '../api/client.js'
import { updateDealer } from '../api/dealers.js'
import DealerForm from '../components/DealerForm.jsx'
import { toDealerFormValues } from '../dealerSchema.js'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { useFetch } from '../hooks/useFetch.js'
import { useLocale } from '../hooks/useLocale.js'

function EditDealerPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { reloadDealers, search } = useOutletContext()
  const { t } = useLocale()
  const { status, data: dealer, error, retry } = useFetch(`/dealers/${id}`)
  const notFound = status === 'error' && error.response?.status === 404

  useDocumentTitle(t('form.editTitle', { title: status === 'success' ? dealer.name : t('dealer.fallbackTitle') }))

  function handleSaved(saved) {
    reloadDealers()
    navigate({ pathname: `/dealers/${saved.id}`, search }, { replace: true, state: { flash: t('dealer.updated') } })
  }

  if (status === 'loading') return <p className="notice">{t('dealer.loading')}</p>

  if (notFound) return <h2>{t('dealer.notFound')}</h2>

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
    <>
      <h2>{t('form.editTitle', { title: dealer.name })}</h2>
      <DealerForm
        key={dealer.id}
        initialValues={toDealerFormValues(dealer)}
        submitLabel={t('form.saveChanges')}
        cancelTo={{ pathname: `/dealers/${id}`, search }}
        onSubmit={(values) => updateDealer(id, values)}
        onSaved={handleSaved}
      />
    </>
  )
}

export default EditDealerPage
