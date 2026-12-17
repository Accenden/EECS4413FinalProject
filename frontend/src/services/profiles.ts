import { ApiRequestError, request, write, type BackendUser } from '../api'
import { emptyAddress } from '../data/demoAccounts'
import type { Address, Customer, PaymentId, Registration } from '../phase2Types'

export interface Shipping {
  recipientName: string
  addressLine1: string
  addressLine2?: string
  city: string
  region?: string
  postalCode: string
  country: string
}

export interface Profile {
  fullName: string
  email?: string
  phone?: string
  shipping?: Shipping
  payment?: { token: 'TEST_APPROVE' | 'TEST_DECLINE'; expiryMonth: number; expiryYear: number }
}

export function shippingFor(address: Address, recipientName: string): Shipping {
  return { recipientName, addressLine1: address.street, city: address.city,
    region: address.province, postalCode: address.postalCode, country: address.country }
}

export function addressFor(shipping?: Shipping): Address {
  if (!shipping) return { ...emptyAddress }
  return { street: [shipping.addressLine1, shipping.addressLine2].filter(Boolean).join(', '),
    city: shipping.city, province: shipping.region ?? '', postalCode: shipping.postalCode, country: shipping.country }
}

export function paymentFor(id: PaymentId): Profile['payment'] {
  return { token: id === 'demo-declined' ? 'TEST_DECLINE' : 'TEST_APPROVE', expiryMonth: 12, expiryYear: 2099 }
}

export function registrationProfile(form: Registration): Profile {
  const fullName = `${form.firstName.trim()} ${form.lastName.trim()}`
  return { fullName, email: form.email.trim(), shipping: shippingFor(form.address, fullName),
    payment: paymentFor(form.paymentId) }
}

export function customerFor(account: Pick<BackendUser, 'id' | 'username' | 'enabled' | 'role'>, profile?: Profile): Customer {
  const [firstName, ...last] = profile?.fullName.trim().split(/\s+/) ?? ['']
  return { id: account.id, username: account.username, enabled: account.enabled,
    role: account.role === 'ADMIN' ? 'admin' : 'customer',
    firstName, lastName: last.join(' '), email: profile?.email ?? '',
    address: addressFor(profile?.shipping), savedProfile: profile,
    paymentId: profile?.payment?.token === 'TEST_DECLINE' ? 'demo-declined' : 'demo-approved' }
}

export async function loadCustomer(account: BackendUser, admin = false) {
  try {
    return customerFor(account, await request<Profile>(admin ? `/api/admin/users/${account.id}/profile` : '/api/profile'))
  } catch (e) {
    // Accounts created before profiles were introduced can still sign in.
    if (e instanceof ApiRequestError && e.status === 404) return customerFor(account)
    throw e
  }
}

export type Section = 'personal' | 'address' | 'payment' | 'all'
export async function saveProfile(customer: Customer, section: Section, admin = false) {
  // PUT replaces the complete profile. Keep fields outside the edited section intact.
  const profile: Profile = { fullName: '', ...customer.savedProfile }
  if (section === 'all' || section === 'personal') {
    profile.fullName = `${customer.firstName} ${customer.lastName}`.trim()
    profile.email = customer.email.trim()
  }
  if (!profile.fullName) throw new Error('Save your personal information first.')
  if (section === 'all' || section === 'address') profile.shipping = shippingFor(customer.address, profile.fullName)
  if (section === 'all' || section === 'payment') profile.payment = paymentFor(customer.paymentId)
  const saved = await write<Profile>(admin ? `/api/admin/users/${customer.id}/profile` : '/api/profile', 'PUT', profile)
  return { ...customer, savedProfile: saved }
}

export function setAccess(id: string, enabled: boolean) {
  return write<BackendUser>(`/api/admin/users/${id}`, 'PATCH', { enabled })
}
