const RAILS_MESSAGES = { 'has already been taken': 'error.taken' }

export function railsErrorsToFormik(errors) {
  return Object.fromEntries(
    Object.entries(errors).map(([field, messages]) => [field, RAILS_MESSAGES[messages[0]] ?? `${field} ${messages.join(' and ')}.`]),
  )
}
