import { useEffect } from 'react'
import { useLocale } from './useLocale.js'

export function useDocumentTitle(title) {
  const { t } = useLocale()

  useEffect(() => {
    document.title = `${title} · ${t('app.name')}`
  }, [title, t])
}
