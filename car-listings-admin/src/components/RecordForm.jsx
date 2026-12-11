import { Form, Formik, useField, useFormikContext } from 'formik'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { describeError } from '../api/client.js'
import { useLocale } from '../hooks/useLocale.js'
import { railsErrorsToFormik } from '../railsErrors.js'

export function FormField({ name, as: Tag = 'input', wide, children, ...props }) {
  const [field, meta] = useField(name)
  const { t } = useLocale()
  const invalid = meta.touched && meta.error

  return (
    <div className={wide ? 'record-form__field record-form__field--wide' : 'record-form__field'}>
      <label htmlFor={`field-${name}`}>{t(`field.${name}`)}</label>
      <Tag
        id={`field-${name}`}
        {...field}
        {...props}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={invalid ? `field-${name}-error` : undefined}
      >
        {children}
      </Tag>
      {invalid && (
        <p id={`field-${name}-error`} className="error">
          {t(meta.error, { field: t(`field.${name}`) })}
        </p>
      )}
    </div>
  )
}

function FocusFirstError({ fields }) {
  const { isSubmitting, errors } = useFormikContext()
  const wasSubmitting = useRef(false)

  useEffect(() => {
    if (wasSubmitting.current && !isSubmitting) {
      const first = fields.find((name) => errors[name])
      if (first) document.getElementById(`field-${first}`).focus()
    }
    wasSubmitting.current = isSubmitting
  }, [isSubmitting, errors, fields])

  return null
}

function RecordForm({ schema, fields, initialValues, submitLabel, cancelTo, onSubmit, onSaved, children }) {
  const { t } = useLocale()

  async function handleSubmit(values, { setErrors, setStatus }) {
    setStatus(undefined)
    let saved
    try {
      saved = await onSubmit(schema.cast(values))
    } catch (err) {
      if (err.response?.status === 422) {
        const errors = railsErrorsToFormik(err.response.data.errors)
        setErrors(errors)
        const other = Object.entries(errors).filter(([name]) => !fields.includes(name))
        if (other.length) setStatus(other.map(([, message]) => message).join(' '))
      } else {
        setStatus(t('form.couldNotSave', { reason: describeError(err, t) }))
      }
      return
    }
    onSaved(saved)
  }

  return (
    <Formik initialValues={initialValues} validationSchema={schema} validateOnBlur={false} onSubmit={handleSubmit}>
      {({ isSubmitting, status }) => (
        <Form className="record-form" noValidate>
          <FocusFirstError fields={fields} />
          {children}
          <div className="record-form__actions">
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

export default RecordForm
