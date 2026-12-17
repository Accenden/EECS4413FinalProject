import { useId, useState } from 'react'
import type { Address, FormErrors, PaymentId } from '../phase2Types'
import { paymentMethods, provinces } from '../data/demoAccounts'
interface FieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  type?: string
  autoComplete?: string
  required?: boolean
  hint?: string
  minLength?: number
  pattern?: string
}
export function Field({
  label,
  value,
  onChange,
  error,
  type = 'text',
  autoComplete,
  required = true,
  hint,
  minLength,
  pattern,
}: FieldProps) {
  const id = useId()
  return (
    <div className="form-field">
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        required={required}
        minLength={minLength}
        pattern={pattern}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? `${id}-help` : undefined}
      />
      {(error || hint) && (
        <span
          id={`${id}-help`}
          className={error ? 'field-error' : 'field-hint'}
        >
          {error ?? hint}
        </span>
      )}
    </div>
  )
}
export function PasswordField({
  label,
  value,
  onChange,
  error,
  autoComplete,
  hint,
  minLength,
  pattern,
}: Omit<FieldProps, 'type'>) {
  const [shown, setShown] = useState(false)
  return (
    <div className="password-field">
      <Field
        label={label}
        value={value}
        onChange={onChange}
        error={error}
        type={shown ? 'text' : 'password'}
        hint={hint}
        minLength={minLength}
        pattern={pattern}
        autoComplete={
          autoComplete ??
          (label === 'Password' ? 'current-password' : 'new-password')
        }
      />
      <button
        type="button"
        className="text-button"
        onClick={() => setShown(!shown)}
        aria-pressed={shown}
      >
        {shown ? 'Hide' : 'Show'} {label.toLowerCase()}
      </button>
    </div>
  )
}
export function AddressFields({
  value,
  onChange,
  errors = {},
}: {
  value: Address
  onChange: (address: Address) => void
  errors?: FormErrors
}) {
  const set = (key: keyof Address, next: string) =>
    onChange({ ...value, [key]: next })
  return (
    <div className="form-grid">
      <div className="full-width">
        <Field
          label="Shipping address"
          value={value.street}
          onChange={(v) => set('street', v)}
          error={errors.street}
          autoComplete="street-address"
        />
      </div>
      <Field
        label="City"
        value={value.city}
        onChange={(v) => set('city', v)}
        error={errors.city}
        autoComplete="address-level2"
      />
      {value.country.toLowerCase() === 'canada' ? (
        <label className="form-field">
          Province *
          <select
            aria-label="Province"
            value={value.province}
            onChange={(e) => set('province', e.target.value)}
            required
            aria-invalid={Boolean(errors.province)}
          >
            <option value="">Choose a province</option>
            {provinces.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          {errors.province && (
            <span className="field-error">{errors.province}</span>
          )}
        </label>
      ) : (
        <Field
          label="Province / region"
          value={value.province}
          onChange={(v) => set('province', v)}
          error={errors.province}
        />
      )}
      <Field
        label="Postal code"
        value={value.postalCode}
        onChange={(v) => set('postalCode', v)}
        error={errors.postalCode}
        autoComplete="postal-code"
      />
      <Field
        label="Country"
        value={value.country}
        onChange={(v) => set('country', v)}
        error={errors.country}
        autoComplete="country-name"
      />
    </div>
  )
}
export function PaymentField({
  value,
  onChange,
}: {
  value: PaymentId
  onChange: (id: PaymentId) => void
}) {
  return (
    <label className="form-field">
      Simulated payment method
      <select
        aria-label="Simulated payment method"
        value={value}
        onChange={(e) => onChange(e.target.value as PaymentId)}
      >
        {paymentMethods.map((p) => (
          <option value={p.id} key={p.id}>
            {p.label}
          </option>
        ))}
      </select>
      <span className="field-hint">
        Fictional test methods only. No card number, CVV or payment is
        collected.
      </span>
    </label>
  )
}
export function DemoNotice() {
  return (
    <p className="demo-notice">
      Use fictional information. Payments are simulated and no card is charged.
    </p>
  )
}
