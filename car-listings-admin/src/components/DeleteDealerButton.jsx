import { useEffect, useRef, useState } from 'react'
import { deleteDealer } from '../api/dealers.js'
import { describeError } from '../api/client.js'
import { useLocale } from '../hooks/useLocale.js'

function DeleteDealerButton({ dealer, onDeleted }) {
  const { t } = useLocale()
  const [step, setStep] = useState('idle')
  const [error, setError] = useState(null)
  const cancelRef = useRef(null)
  const deleteRef = useRef(null)
  const wasIdle = useRef(true)

  useEffect(() => {
    if (step === 'confirming') cancelRef.current.focus()
    if (step === 'idle' && !wasIdle.current) deleteRef.current.focus()
    wasIdle.current = step === 'idle'
  }, [step])

  async function confirm() {
    setStep('deleting')
    setError(null)
    try {
      await deleteDealer(dealer.id)
    } catch (err) {
      setError(err)
      setStep('confirming')
      return
    }
    onDeleted()
  }

  if (step === 'idle') {
    return (
      <button ref={deleteRef} type="button" className="danger" onClick={() => setStep('confirming')}>
        {t('dealer.delete')}
      </button>
    )
  }

  return (
    <div className="confirm" role="group" aria-labelledby="confirm-delete">
      <p id="confirm-delete">{t('dealer.confirmDelete', { name: dealer.name })}</p>
      <div className="actions">
        <button type="button" className="danger" disabled={step === 'deleting'} onClick={confirm}>
          {step === 'deleting' ? t('dealer.deleting') : t('dealer.confirmYes')}
        </button>
        <button ref={cancelRef} type="button" disabled={step === 'deleting'} onClick={() => setStep('idle')}>
          {t('form.cancel')}
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {t('dealer.couldNotDelete', { reason: describeError(error, t) })}
        </p>
      )}
    </div>
  )
}

export default DeleteDealerButton
