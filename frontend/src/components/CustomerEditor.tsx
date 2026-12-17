import { useEffect, useState, type FormEvent } from 'react'
import type { Customer, FormErrors } from '../phase2Types'
import { saveProfile } from '../services/profiles'
import { useAuth } from '../context/AuthContext'
import { validateAddress, validatePersonal } from '../utils/validation'
import { paymentLabel } from '../data/demoAccounts'
import { Field, AddressFields, PaymentField } from './FormFields'
export function AddressDisplay({ customer }: { customer: Customer }) {
  const a = customer.address
  return (
    <address>
      {a.street || 'No address saved'}
      <br />
      {a.city}
      {a.province && `, ${a.province}`} {a.postalCode}
      <br />
      {a.country}
    </address>
  )
}
export function CustomerEditor({
  customer,
  section = 'all',
  onSaved,
}: {
  customer: Customer
  onSaved?: (value: Customer) => void
  section?: 'personal' | 'address' | 'payment' | 'all'
}) {
  const auth = useAuth()
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState<Customer>(() => structuredClone(customer))
  const [editing, setEditing] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    setDraft(structuredClone(customer))
  }, [customer])
  const personal = section === 'personal' || section === 'all'
  const address = section === 'address' || section === 'all'
  const payment = section === 'payment' || section === 'all'
  async function save(event: FormEvent) {
    event.preventDefault()
    setError('')
    setMessage('')
    const validation = {
      ...(personal ? validatePersonal(draft) : {}),
      ...(address ? validateAddress(draft.address) : {}),
    }
    setErrors(validation)
    if (Object.keys(validation).length) {
      setError('Correct the highlighted fields.')
      return
    }
    try {
      setBusy(true)
      const saved = await saveProfile(draft, section, Boolean(onSaved))
      if (onSaved) onSaved(saved)
      else auth.setProfile(saved)
      setEditing(false)
      setMessage('Changes saved.')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="profile-editor">
      {editing ? (
        <form onSubmit={save} noValidate>
          {personal && (
            <div className="form-grid">
              <Field
                label="First name"
                value={draft.firstName}
                onChange={(firstName) => setDraft({ ...draft, firstName })}
                error={errors.firstName}
              />
              <Field
                label="Last name"
                value={draft.lastName}
                onChange={(lastName) => setDraft({ ...draft, lastName })}
                error={errors.lastName}
              />
              <div className="full-width">
                <Field
                  label="Email"
                  type="email"
                  value={draft.email}
                  onChange={(email) => setDraft({ ...draft, email })}
                  error={errors.email}
                />
              </div>
            </div>
          )}
          {address && (
            <AddressFields
              value={draft.address}
              onChange={(value) => setDraft({ ...draft, address: value })}
              errors={errors}
            />
          )}
          {payment && (
            <PaymentField
              value={draft.paymentId}
              onChange={(paymentId) => setDraft({ ...draft, paymentId })}
            />
          )}
          <div className="form-actions">
            <button className="primary" disabled={busy}>Save changes</button>
            <button
              type="button"
              onClick={() => {
                setDraft(structuredClone(customer))
                setEditing(false)
                setErrors({})
                setError('')
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          {personal && (
            <dl className="profile-values">
              <div>
                <dt>Name</dt>
                <dd>
                  {`${customer.firstName} ${customer.lastName}`.trim() ||
                    'Not provided'}
                </dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{customer.email || 'Not provided'}</dd>
              </div>
              <div>
                <dt>Username</dt>
                <dd>{customer.username}</dd>
              </div>
            </dl>
          )}
          {address && <AddressDisplay customer={customer} />}
          {payment && <p>{customer.savedProfile?.payment ? paymentLabel(customer.paymentId) : 'No payment method saved'}</p>}
          <button
            onClick={() => {
              setEditing(true)
              setMessage('')
              setError('')
            }}
          >
            Edit{' '}
            {section === 'all'
              ? 'customer information'
              : section === 'personal'
                ? 'personal information'
                : section === 'address'
                  ? 'shipping address'
                  : 'payment information'}
          </button>
        </>
      )}
      {message && (
        <p role="status" className="success">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </section>
  )
}
