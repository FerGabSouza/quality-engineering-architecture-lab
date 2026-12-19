/** Maps API problem types to user-facing copy; unknown types fall back to a generic message. */
const MESSAGES = {
  unauthorized: 'Username and password do not match.',
  'user-locked-out': 'This user has been locked out.',
  'payment-declined': 'Your card was declined. Try another card.',
  'payment-gateway-unavailable': 'Payments are temporarily unavailable. Please try again.',
  'payment-gateway-timeout': 'The payment provider took too long to answer. You were not charged.',
  'out-of-stock': 'Some items are no longer available in the requested quantity.',
  'validation-error': 'Please review the highlighted information.',
};

export function messageFor(error) {
  return MESSAGES[error?.problemType] ?? 'Something went wrong. Please try again.';
}
