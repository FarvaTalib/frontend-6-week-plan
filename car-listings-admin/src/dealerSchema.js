import { object, string } from 'yup'
import { LOCATIONS } from './carSchema.js'

export const DEALER_FIELDS = ['name', 'city', 'licence_number', 'email', 'phone']

export const dealerSchema = object({
  name: string().trim().min(2, 'error.name').max(80, 'error.name').required('error.name'),
  city: string().oneOf(LOCATIONS, 'error.city').required('error.city'),
  email: string().trim().lowercase().email('error.email').required('error.email'),
  phone: string()
    .transform((value) => value?.replace(/[\s-]/g, ''))
    .matches(/^\+971\d{8,9}$/, 'error.phone')
    .required('error.phone'),
  licence_number: string()
    .trim()
    .matches(/^\d{6}$/, 'error.licence_number')
    .required('error.licence_number'),
})

export function toDealerFormValues(dealer) {
  return Object.fromEntries(DEALER_FIELDS.map((name) => [name, String(dealer[name] ?? '')]))
}
