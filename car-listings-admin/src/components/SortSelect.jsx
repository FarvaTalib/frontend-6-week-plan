import { useLocale } from '../hooks/useLocale.js'

function SortSelect({ value, onChange }) {
  const { t } = useLocale()

  return (
    <div className="field">
      <label htmlFor="sort">{t('cars.sort')}</label>
      <select id="sort" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{t('cars.sortListing')}</option>
        <option value="price-asc">{t('cars.sortPriceAsc')}</option>
        <option value="price-desc">{t('cars.sortPriceDesc')}</option>
      </select>
    </div>
  )
}

export default SortSelect
