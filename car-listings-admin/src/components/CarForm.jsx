import { useLocale } from '../hooks/useLocale.js'
import { BODIES, FIELD_ORDER, LOCATIONS, carSchema } from '../carSchema.js'
import RecordForm, { FormField } from './RecordForm.jsx'

function CarForm(props) {
  const { t } = useLocale()

  return (
    <RecordForm schema={carSchema} fields={FIELD_ORDER} {...props}>
      <FormField name="title" wide placeholder="2021 Toyota Corolla" />
      <FormField name="make" />
      <FormField name="body" as="select">
        <option value="">{t('form.choose')}</option>
        {BODIES.map((body) => (
          <option key={body}>{body}</option>
        ))}
      </FormField>
      <FormField name="location" as="select">
        <option value="">{t('form.choose')}</option>
        {LOCATIONS.map((location) => (
          <option key={location}>{location}</option>
        ))}
      </FormField>
      <FormField name="price" inputMode="numeric" dir="ltr" />
      <FormField name="km" inputMode="numeric" dir="ltr" />
      <FormField name="vin" wide autoCapitalize="characters" spellCheck={false} dir="ltr" />
    </RecordForm>
  )
}

export default CarForm
