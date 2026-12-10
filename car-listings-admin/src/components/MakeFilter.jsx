import { useLocale } from '../hooks/useLocale.js'

function MakeFilter({ makes, value, onChange }) {
  const { t } = useLocale()

  return (
    <div className="field">
      <label htmlFor="make-filter">{t('cars.make')}</label>
      <select id="make-filter" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{t('cars.allMakes')}</option>
        {makes.map((make) => (
          <option key={make} value={make}>
            {make}
          </option>
        ))}
      </select>
    </div>
  )
}

export default MakeFilter
