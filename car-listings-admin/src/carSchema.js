import { number, object, string } from 'yup'

export const BODIES = ['Sedan', 'SUV', 'Hatchback', 'Coupe', 'Pickup']
export const LOCATIONS = ['Abu Dhabi', 'Ajman', 'Dubai', 'Fujairah', 'Ras Al Khaimah', 'Sharjah', 'Umm Al Quwain']

export const FIELD_ORDER = ['title', 'make', 'body', 'location', 'price', 'km', 'vin']

export const EMPTY_CAR = Object.fromEntries(FIELD_ORDER.map((name) => [name, '']))

const RAILS_MESSAGES = { 'has already been taken': 'error.taken' }

export const carSchema = object({
  title: string().trim().min(3, 'error.title').required('error.title'),
  make: string().trim().required('error.make'),
  body: string().oneOf(BODIES, 'error.body').required('error.body'),
  location: string().oneOf(LOCATIONS, 'error.location').required('error.location'),
  price: number().typeError('error.price').integer('error.price').min(1000, 'error.price').required('error.price'),
  km: number().typeError('error.km').integer('error.km').min(0, 'error.km').required('error.km'),
  vin: string()
    .trim()
    .uppercase()
    .matches(/^[A-HJ-NPR-Z0-9]{17}$/, 'error.vin')
    .required('error.vinRequired'),
})

export function railsErrorsToFormik(errors) {
  return Object.fromEntries(
    Object.entries(errors).map(([field, messages]) => [field, RAILS_MESSAGES[messages[0]] ?? `${field} ${messages.join(' and ')}.`]),
  )
}

export function toFormValues(car) {
  return Object.fromEntries(FIELD_ORDER.map((name) => [name, String(car[name] ?? '')]))
}
