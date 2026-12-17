import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { CustomerEditor } from '../components/CustomerEditor'
import { DemoNotice } from '../components/FormFields'
import { OrderPage, PurchaseHistory } from './Orders'
import { loginUrl } from './AuthPage'
export function SignOutButton() {
  const auth = useAuth()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function signOut() {
    setBusy(true)
    setError('')
    try {
      await auth.logout()
      window.location.hash = '/shop'
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <button
        className="text-button"
        disabled={busy}
        onClick={() => void signOut()}
      >
        {busy ? 'Signing out…' : 'Sign out'}
      </button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </>
  )
}
export function AccountPage({ path }: { path: string }) {
  const auth = useAuth()
  if (auth.loading) return <p role="status">Checking your session…</p>
  if (!auth.user || !auth.profile)
    return (
      <>
        <h1>My account</h1>
        <p>Sign in to view your profile and purchase history.</p>
        <a className="primary button-link" href={loginUrl('/account')}>
          Sign in
        </a>{' '}
        <a href="#/register">Register</a>
      </>
    )
  const section = path.split('/')[2] || 'personal'
  const orderId = path.split('/')[3]
  return (
    <>
      <h1>My account</h1>
      <p>
        Signed in as {auth.user.username}
      </p>
      <DemoNotice />
      <div className="account-layout">
        <nav className="section-nav" aria-label="Account sections">
          <a
            href="#/account/personal"
            aria-current={section === 'personal' ? 'page' : undefined}
          >
            Personal information
          </a>
          <a
            href="#/account/address"
            aria-current={section === 'address' ? 'page' : undefined}
          >
            Shipping address
          </a>
          <a
            href="#/account/payment"
            aria-current={section === 'payment' ? 'page' : undefined}
          >
            Payment information
          </a>
          <a
            href="#/account/orders"
            aria-current={section === 'orders' ? 'page' : undefined}
          >
            Purchase history
          </a>
          <SignOutButton />
        </nav>
        <section className="account-content">
          {section === 'orders' ? (
            orderId ? (
              <OrderPage id={orderId} />
            ) : (
              <>
                <h2>Purchase history</h2>
                <PurchaseHistory key={auth.user.id} />
              </>
            )
          ) : section === 'personal' ||
            section === 'address' ||
            section === 'payment' ? (
            <>
              <h2>
                {section === 'personal'
                  ? 'Personal information'
                  : section === 'address'
                    ? 'Shipping address'
                    : 'Payment information'}
              </h2>
              <CustomerEditor
                key={section}
                customer={auth.profile}
                section={section}
              />
            </>
          ) : (
            <p>Account section not found.</p>
          )}
        </section>
      </div>
    </>
  )
}
