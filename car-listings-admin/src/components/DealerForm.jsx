import { DEALER_FIELDS, dealerSchema } from '../dealerSchema.js'
import { LOCATIONS } from '../carSchema.js'
import { useLocale } from '../hooks/useLocale.js'
import RecordForm, { FormField } from './RecordForm.jsx'

function DealerForm(props) {
  const { t } = useLocale()

  return (
    <RecordForm schema={dealerSchema} fields={DEALER_FIELDS} {...props}>
      <FormField name="name" wide />
      <FormField name="city" as="select">
        <option value="">{t('form.choose')}</option>
        {LOCATIONS.map((city) => (
          <option key={city}>{city}</option>
        ))}
      </FormField>
      <FormField name="licence_number" inputMode="numeric" dir="ltr" />
      <FormField name="email" type="email" autoComplete="off" dir="ltr" />
      <FormField name="phone" type="tel" placeholder="+971501234567" dir="ltr" />
    </RecordForm>
  )
}

export default DealerForm
