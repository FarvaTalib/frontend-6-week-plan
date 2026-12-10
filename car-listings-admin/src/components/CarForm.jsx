import { Form, Formik, useField, useFormikContext } from 'formik'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { describeError } from '../api/client.js'
import { BODIES, FIELD_ORDER, LOCATIONS, carSchema, railsErrorsToFormik } from '../carSchema.js'

function FormField({ name, label, as: Tag = 'input', wide, children, ...props }) {
  const [field, meta] = useField(name)
  const invalid = meta.touched && meta.error

  return (
    <div className={wide ? 'car-form__field car-form__field--wide' : 'car-form__field'}>
      <label htmlFor={`car-${name}`}>{label}</label>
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
          {meta.error}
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
        setStatus(`Could not save. ${describeError(err)}`)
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
          <FormField name="title" label="Title" wide placeholder="2021 Toyota Corolla" />
          <FormField name="make" label="Make" />
          <FormField name="body" label="Body" as="select">
            <option value="">Choose…</option>
            {BODIES.map((body) => (
              <option key={body}>{body}</option>
            ))}
          </FormField>
          <FormField name="location" label="Location" as="select">
            <option value="">Choose…</option>
            {LOCATIONS.map((location) => (
              <option key={location}>{location}</option>
            ))}
          </FormField>
          <FormField name="price" label="Price (AED)" inputMode="numeric" />
          <FormField name="km" label="Mileage (km)" inputMode="numeric" />
          <FormField name="vin" label="VIN" wide autoCapitalize="characters" spellCheck={false} />
          <div className="car-form__actions">
            <button type="submit" disabled={isSubmitting}>
              {submitLabel}
            </button>
            <Link to={cancelTo}>Cancel</Link>
            <p role="status">{isSubmitting ? 'Saving…' : status}</p>
          </div>
        </Form>
      )}
    </Formik>
  )
}

export default CarForm
