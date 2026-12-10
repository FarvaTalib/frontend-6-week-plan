import { number, object, string } from 'yup'

export const BODIES = ['Sedan', 'SUV', 'Hatchback', 'Coupe', 'Pickup']
export const LOCATIONS = ['Abu Dhabi', 'Ajman', 'Dubai', 'Fujairah', 'Ras Al Khaimah', 'Sharjah', 'Umm Al Quwain']

export const FIELD_LABELS = {
  title: 'Title',
  make: 'Make',
  body: 'Body',
  location: 'Location',
  price: 'Price',
  km: 'Mileage',
  vin: 'VIN',
}

export const FIELD_ORDER = Object.keys(FIELD_LABELS)

export const EMPTY_CAR = Object.fromEntries(FIELD_ORDER.map((name) => [name, '']))

const PRICE_MESSAGE = 'Enter a whole price of at least AED 1,000.'
const KM_MESSAGE = 'Enter the mileage as a whole number, 0 or more.'

export const carSchema = object({
  title: string().trim().min(3, 'Enter a title of at least 3 characters.').required('Enter a title of at least 3 characters.'),
  make: string().trim().required('Enter the make.'),
  body: string().oneOf(BODIES, 'Choose a body type.').required('Choose a body type.'),
  location: string().oneOf(LOCATIONS, 'Choose a location.').required('Choose a location.'),
  price: number().typeError(PRICE_MESSAGE).integer(PRICE_MESSAGE).min(1000, PRICE_MESSAGE).required(PRICE_MESSAGE),
  km: number().typeError(KM_MESSAGE).integer(KM_MESSAGE).min(0, KM_MESSAGE).required(KM_MESSAGE),
  vin: string()
    .trim()
    .uppercase()
    .matches(/^[A-HJ-NPR-Z0-9]{17}$/, 'Enter the 17-character VIN (letters and digits, no I, O or Q).')
    .required('Enter the VIN.'),
})

export function railsErrorsToFormik(errors) {
  return Object.fromEntries(
    Object.entries(errors).map(([field, messages]) => [field, `${FIELD_LABELS[field] ?? field} ${messages.join(' and ')}.`]),
  )
}

export function toFormValues(car) {
  return Object.fromEntries(FIELD_ORDER.map((name) => [name, String(car[name] ?? '')]))
}
