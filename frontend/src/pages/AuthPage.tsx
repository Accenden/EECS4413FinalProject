import { useState, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'
import { ApiRequestError } from '../api'
import { emptyAddress } from '../data/demoAccounts'
import {
  Field,
  PasswordField,
  AddressFields,
  PaymentField,
} from '../components/FormFields'
import { validateRegistration } from '../utils/validation'
import type { FormErrors, Registration } from '../phase2Types'
export function loginUrl(returnTo: string) {
  return `#/login?returnTo=${encodeURIComponent(returnTo)}`
}
export function AuthPage({
  register = false,
  query,
}: {
  register?: boolean
  query: string
}) {
  const auth = useAuth()
  const requested = new URLSearchParams(query).get('returnTo') ?? '/account'
  const returnTo = ['/checkout', '/admin', '/account'].includes(requested)
    ? requested
    : '/account'
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [form, setForm] = useState<Registration>({
    username: '',
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    address: { ...emptyAddress },
    paymentId: 'demo-approved',
  })
  const [errors, setErrors] = useState<FormErrors>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  function set(key: keyof Registration, value: string) {
    setForm({ ...form, [key]: value })
  }
  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setErrors({})
    if (register) {
      const validation = validateRegistration(form)
      setErrors(validation)
      if (Object.keys(validation).length) {
        setError('Correct the highlighted fields.')
        return
      }
    } else if (!username.trim() || !password) {
      setError('Enter your username and password.')
      return
    }
    setBusy(true)
    try {
      if (register) await auth.register(form)
      else await auth.login(username.trim(), password)
      setPassword('')
      setForm({ ...form, password: '', confirmPassword: '' })
      window.location.hash = returnTo
    } catch (e) {
      if (!(e instanceof ApiRequestError) || e.status >= 500)
        setError(
          'The account service is temporarily unavailable. Please try again.',
        )
      else if (e.status === 401) setError('Incorrect username or password.')
      else setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className={register ? 'registration-page' : 'auth-page'}>
      <h1>{register ? 'Create an account' : 'Sign in'}</h1>
      {returnTo === '/checkout' && (
        <p>
          Your cart is saved. After signing in, you will return to checkout.
        </p>
      )}
      {auth.user && (
        <p>
          Currently signed in as {auth.user.username}. You can{' '}
          <a href={`#${returnTo}`}>continue</a> or sign in to another account.
        </p>
      )}
      {auth.loading && <p role="status">Checking your current session…</p>}
      <form onSubmit={submit} noValidate>
        {register ? (
          <>
            <div className="form-grid">
              <Field
                label="Username"
                value={form.username}
                onChange={(v) => set('username', v)}
                error={errors.username}
              />
              <Field
                label="Email"
                value={form.email}
                onChange={(v) => set('email', v)}
                error={errors.email}
                type="email"
              />
              <Field
                label="First name"
                value={form.firstName}
                onChange={(v) => set('firstName', v)}
                error={errors.firstName}
              />
              <Field
                label="Last name"
                value={form.lastName}
                onChange={(v) => set('lastName', v)}
                error={errors.lastName}
              />
              <PasswordField
                label="Password"
                autoComplete="new-password"
                value={form.password}
                onChange={(v) => set('password', v)}
                error={errors.password}
                minLength={15}
                pattern=".{15,128}"
                hint="Use 15–128 characters, including at least one non-space character."
              />
              <PasswordField
                label="Confirm password"
                autoComplete="new-password"
                minLength={15}
                pattern=".{15,128}"
                value={form.confirmPassword}
                onChange={(v) => set('confirmPassword', v)}
                error={errors.confirmPassword}
              />
            </div>
            <h2>Shipping address</h2>
            <AddressFields
              value={form.address}
              onChange={(address) => setForm({ ...form, address })}
              errors={errors}
            />
            <h2>Simulated billing information</h2>
            <PaymentField
              value={form.paymentId}
              onChange={(paymentId) => setForm({ ...form, paymentId })}
            />
          </>
        ) : (
          <>
            <Field
              label="Username"
              value={username}
              onChange={setUsername}
              autoComplete="username"
            />
            <PasswordField
              label="Password"
              value={password}
              onChange={setPassword}
            />
          </>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button className="primary" disabled={busy || auth.loading}>
          {busy ? 'Please wait…' : register ? 'Register' : 'Sign in'}
        </button>
      </form>
      <p className="form-switch">
        {register ? 'Already have an account? ' : 'Need an account? '}
        <a
          href={`#/${register ? 'login' : 'register'}?returnTo=${encodeURIComponent(returnTo)}`}
        >
          {register ? 'Sign in' : 'Register'}
        </a>
      </p>
    </section>
  )
}
