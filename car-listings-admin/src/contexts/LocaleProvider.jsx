import { useEffect, useMemo, useState } from 'react'
import { messages } from '../i18n/messages.js'
import { LocaleContext } from './LocaleContext.js'

const LOCALE_KEY = 'car-listings-admin:locale'
const LOCALES = {
  en: { dir: 'ltr', intl: 'en-US' },
  ar: { dir: 'rtl', intl: 'ar-AE' },
}

function readLocale() {
  try {
    const saved = localStorage.getItem(LOCALE_KEY)
    return saved in LOCALES ? saved : 'en'
  } catch {
    return 'en'
  }
}

function interpolate(text, vars) {
  return text.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? vars[name] : match))
}

function LocaleProvider({ children }) {
  const [locale, setLocale] = useState(readLocale)
  const { dir, intl } = LOCALES[locale]

  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = dir
    localStorage.setItem(LOCALE_KEY, locale)
  }, [locale, dir])

  const value = useMemo(() => {
    const plural = new Intl.PluralRules(intl)
    const number = new Intl.NumberFormat(intl)
    const price = new Intl.NumberFormat(intl, { style: 'currency', currency: 'AED', maximumFractionDigits: 0 })
    const km = new Intl.NumberFormat(intl, { style: 'unit', unit: 'kilometer' })
    const date = new Intl.DateTimeFormat(intl, { dateStyle: 'medium', timeZone: 'Asia/Dubai' })
    const lookup = (key) => messages[locale][key] ?? messages.en[key]

    function t(key, vars = {}) {
      const hasCount = typeof vars.count === 'number'
      const text = lookup(key) ?? (hasCount ? (lookup(`${key}.${plural.select(vars.count)}`) ?? lookup(`${key}.other`)) : undefined)
      return interpolate(text ?? key, hasCount ? { ...vars, count: number.format(vars.count) } : vars)
    }

    return {
      locale,
      dir,
      setLocale,
      t,
      formatPrice: (n) => price.format(n),
      formatKm: (n) => km.format(n),
      formatDate: (iso) => (iso ? date.format(new Date(iso)) : '—'),
    }
  }, [locale, dir, intl])

  return <LocaleContext value={value}>{children}</LocaleContext>
}

export default LocaleProvider
