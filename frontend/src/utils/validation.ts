import type {
  Address,
  Customer,
  FormErrors,
  Registration,
} from '../phase2Types'
import { provinces } from '../data/demoAccounts'
export const validEmail = (email: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
export function validateAddress(address: Address): FormErrors {
  const errors: FormErrors = {}
  if (!address.street.trim()) errors.street = 'Enter a shipping address.'
  if (!address.city.trim()) errors.city = 'Enter a city.'
  if (!address.province.trim()) errors.province = 'Choose a province or region.'
  if (!address.country.trim()) errors.country = 'Enter a country.'
  if (!address.postalCode.trim()) errors.postalCode = 'Enter a postal code.'
  if (address.country.trim().toLowerCase() === 'canada') {
    if (!provinces.includes(address.province))
      errors.province = 'Choose a Canadian province or territory.'
    if (
      !/^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTVWXYZ][ -]?\d[ABCEGHJ-NPRSTVWXYZ]\d$/i.test(
        address.postalCode.trim(),
      )
    )
      errors.postalCode = 'Enter a valid Canadian postal code, such as M5V 2T6.'
  }
  return errors
}
export function validatePersonal(
  person: Pick<Customer, 'firstName' | 'lastName' | 'email'>,
): FormErrors {
  const errors: FormErrors = {}
  if (!person.firstName.trim()) errors.firstName = 'Enter a first name.'
  if (!person.lastName.trim()) errors.lastName = 'Enter a last name.'
  if (!validEmail(person.email)) errors.email = 'Enter a valid email address.'
  return errors
}
export function validateRegistration(form: Registration): FormErrors {
  const errors = { ...validatePersonal(form), ...validateAddress(form.address) }
  if (!/^[A-Za-z0-9_-]{3,32}$/.test(form.username))
    errors.username = 'Use 3–32 letters, numbers, underscores or hyphens.'
  if (
    form.password.trim().length === 0 ||
    form.password.length < 15 ||
    form.password.length > 128
  )
    errors.password =
      'Use 15–128 characters, matching the existing backend requirement.'
  if (form.password !== form.confirmPassword)
    errors.confirmPassword = 'Passwords do not match.'
  return errors
}
