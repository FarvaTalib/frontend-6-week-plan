import { useRef, useState } from 'react'
import { describeError } from '../api/client.js'

const BODIES = ['Sedan', 'SUV', 'Hatchback', 'Coupe', 'Pickup']
const LOCATIONS = ['Abu Dhabi', 'Ajman', 'Dubai', 'Fujairah', 'Ras Al Khaimah', 'Sharjah', 'Umm Al Quwain']
const EMPTY = { title: '', make: '', body: '', location: '', price: '', km: '' }
const FIELD_ORDER = ['title', 'make', 'body', 'location', 'price', 'km']

function validate(values) {
  const errors = {}
  const title = values.title.trim()
  const price = Number(values.price)
  const km = Number(values.km)

  if (title.length < 3) errors.title = 'Enter a title of at least 3 characters.'
  if (!values.make.trim()) errors.make = 'Enter the make.'
  if (!values.body) errors.body = 'Choose a body type.'
  if (!values.location) errors.location = 'Choose a location.'
  if (values.price === '' || !Number.isInteger(price) || price < 1000) {
    errors.price = 'Enter a whole price of at least AED 1,000.'
  }
  if (values.km === '' || !Number.isInteger(km) || km < 0) {
    errors.km = 'Enter the mileage as a whole number, 0 or more.'
  }
  return errors
}

function AddCarForm({ makes, onAdd }) {
  const [values, setValues] = useState(EMPTY)
  const [submitted, setSubmitted] = useState(false)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const inputRefs = useRef({})

  const errors = validate(values)
  const showError = (name) => submitted && errors[name]

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const firstInvalid = FIELD_ORDER.find((name) => errors[name])

    if (firstInvalid) {
      setSubmitted(true)
      setMessage('')
      inputRefs.current[firstInvalid].focus()
      return
    }

    const car = {
      title: values.title.trim(),
      make: values.make.trim(),
      body: values.body,
      location: values.location,
      price: Number(values.price),
      km: Number(values.km),
    }
    setSaving(true)
    setMessage('Saving…')
    try {
      await onAdd(car)
      setValues(EMPTY)
      setSubmitted(false)
      setMessage(`Added ${car.title}.`)
      inputRefs.current.title.focus()
    } catch (err) {
      setMessage(`Could not save. ${describeError(err)}`)
    } finally {
      setSaving(false)
    }
  }

  function fieldProps(name) {
    return {
      id: `add-${name}`,
      name,
      value: values[name],
      onChange: handleChange,
      ref: (element) => {
        inputRefs.current[name] = element
      },
      'aria-invalid': showError(name) ? true : undefined,
      'aria-describedby': showError(name) ? `add-${name}-error` : undefined,
    }
  }

  function error(name) {
    return showError(name) ? (
      <p id={`add-${name}-error`} className="error">
        {errors[name]}
      </p>
    ) : null
  }

  return (
    <form className="add-car" onSubmit={handleSubmit} noValidate>
      <div className="add-car__field add-car__field--wide">
        <label htmlFor="add-title">Title</label>
        <input {...fieldProps('title')} placeholder="2021 Toyota Corolla" />
        {error('title')}
      </div>
      <div className="add-car__field">
        <label htmlFor="add-make">Make</label>
        <input {...fieldProps('make')} list="add-make-options" />
        <datalist id="add-make-options">
          {makes.map((make) => (
            <option key={make} value={make} />
          ))}
        </datalist>
        {error('make')}
      </div>
      <div className="add-car__field">
        <label htmlFor="add-body">Body</label>
        <select {...fieldProps('body')}>
          <option value="">Choose…</option>
          {BODIES.map((body) => (
            <option key={body}>{body}</option>
          ))}
        </select>
        {error('body')}
      </div>
      <div className="add-car__field">
        <label htmlFor="add-location">Location</label>
        <select {...fieldProps('location')}>
          <option value="">Choose…</option>
          {LOCATIONS.map((location) => (
            <option key={location}>{location}</option>
          ))}
        </select>
        {error('location')}
      </div>
      <div className="add-car__field">
        <label htmlFor="add-price">Price (AED)</label>
        <input {...fieldProps('price')} inputMode="numeric" />
        {error('price')}
      </div>
      <div className="add-car__field">
        <label htmlFor="add-km">Mileage (km)</label>
        <input {...fieldProps('km')} inputMode="numeric" />
        {error('km')}
      </div>
      <div className="add-car__actions">
        <button type="submit" disabled={saving}>
          Add car
        </button>
        <p role="status">{message}</p>
      </div>
    </form>
  )
}

export default AddCarForm
