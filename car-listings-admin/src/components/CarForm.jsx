import { Form, Formik, useField, useFormikContext } from 'formik'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { describeError } from '../api/client.js'
import { useLocale } from '../hooks/useLocale.js'
import { BODIES, FIELD_ORDER, LOCATIONS, carSchema, railsErrorsToFormik } from '../carSchema.js'

function FormField({ name, as: Tag = 'input', wide, children, ...props }) {
  const [field, meta] = useField(name)
  const { t } = useLocale()
  const invalid = meta.touched && meta.error

  return (
    <div className={wide ? 'car-form__field car-form__field--wide' : 'car-form__field'}>
      <label htmlFor={`car-${name}`}>{t(`field.${name}`)}</label>
      <Tag
        id={`car-${name}`}
        {...field}
        {...props}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={invalid ? `car-${name}-error` : undefined}
      >
        {children}
      </Tag>
      {invalid && (
        <p id={`car-${name}-error`} className="error">
          {t(meta.error, { field: t(`field.${name}`) })}
        </p>
      )}
    </div>
  )
}

function FocusFirstError() {
  const { isSubmitting, errors } = useFormikContext()
  const wasSubmitting = useRef(false)

  useEffect(() => {
    if (wasSubmitting.current && !isSubmitting) {
      const first = FIELD_ORDER.find((name) => errors[name])
      if (first) document.getElementById(`car-${first}`).focus()
    }
    wasSubmitting.current = isSubmitting
  }, [isSubmitting, errors])

  return null
}

function CarForm({ initialValues, submitLabel, cancelTo, onSubmit, onSaved }) {
  const { t } = useLocale()

  async function handleSubmit(values, { setErrors, setStatus }) {
    setStatus(undefined)
    let saved
    try {
      saved = await onSubmit(carSchema.cast(values))
    } catch (err) {
      if (err.response?.status === 422) {
        const errors = railsErrorsToFormik(err.response.data.errors)
        setErrors(errors)
        const other = Object.entries(errors).filter(([name]) => !FIELD_ORDER.includes(name))
        if (other.length) setStatus(other.map(([, message]) => message).join(' '))
      } else {
        setStatus(t('form.couldNotSave', { reason: describeError(err, t) }))
      }
      return
    }
    onSaved(saved)
  }

  return (
    <Formik initialValues={initialValues} validationSchema={carSchema} validateOnBlur={false} onSubmit={handleSubmit}>
      {({ isSubmitting, status }) => (
        <Form className="car-form" noValidate>
          <FocusFirstError />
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
          <div className="car-form__actions">
            <button type="submit" disabled={isSubmitting}>
              {submitLabel}
            </button>
            <Link to={cancelTo}>{t('form.cancel')}</Link>
            <p role="status">{isSubmitting ? t('form.saving') : status}</p>
          </div>
        </Form>
      )}
    </Formik>
  )
}

export default CarForm
