import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { saveProfile } from '../services/profiles'
import { emptyAddress } from '../data/demoAccounts'
import {
  AddressFields,
  PaymentField,
  DemoNotice,
} from '../components/FormFields'
import { CartSummary } from '../CartView'
import { ProductImage } from '../components/ProductCard'
import { validateAddress, validatePersonal } from '../utils/validation'
import { loginUrl } from './AuthPage'
import type { Address, FormErrors, PaymentId } from '../phase2Types'
import type { Product } from '../types'
export function CheckoutPage({ products }: { products: Product[] }) {
  const auth = useAuth()
  const cart = useCart()
  const [address, setAddress] = useState<Address>({ ...emptyAddress })
  const [payment, setPayment] = useState<PaymentId>('demo-approved')
  const [differentAddress, setDifferentAddress] = useState(false)
  const [differentPayment, setDifferentPayment] = useState(false)
  const [saveAddress, setSaveAddress] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const locked = useRef(false)
  const submission = useRef(crypto.randomUUID())
  useEffect(() => {
    if (auth.profile) {
      setAddress({ ...auth.profile.address })
      setPayment(auth.profile.paymentId)
      setDifferentAddress(!auth.profile.savedProfile?.shipping)
      setDifferentPayment(!auth.profile.savedProfile?.payment)
    }
  }, [auth.profile])
  if (auth.loading) return <p role="status">Checking your session…</p>
  if (!auth.user || !auth.profile)
    return (
      <>
        <h1>Checkout</h1>
        <p>Sign in or register to continue. Your cart will be retained.</p>
        <div className="form-actions">
          <a className="primary button-link" href={loginUrl('/checkout')}>
            Sign in to checkout
          </a>
          <a
            className="secondary button-link"
            href="#/register?returnTo=%2Fcheckout"
          >
            Register
          </a>
          <a href="#/cart">Back to cart</a>
        </div>
      </>
    )
  if (!cart.ready)
    return (
      <>
        <h1>Checkout</h1>
        <p>Your cart is unavailable. Return to the cart and reload to retry.</p>
        <a href="#/cart">Back to cart</a>
      </>
    )
  if (!cart.count)
    return (
      <>
        <h1>Checkout</h1>
        <p>Your cart is empty. Add products before placing an order.</p>
        <a href="#/shop">Continue shopping</a>
      </>
    )
  const shipping = differentAddress ? address : auth.profile.address
  const insufficient = cart.lines.flatMap((line) => {
    const p = products.find((p) => p.id === line.itemId)
    return !p || line.quantity > (p.stock ?? 0)
      ? [
          `${p?.brand ?? ''} ${p?.name ?? line.name}: ${p?.stock ?? 0} available, ${line.quantity} requested.`,
        ]
      : []
  })
  const missingPersonal = Object.keys(validatePersonal(auth.profile)).length > 0
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (locked.current) return
    setError('')
    const validation = differentAddress ? validateAddress(shipping) : {}
    setErrors(validation)
    if (Object.keys(validation).length) {
      setError('Enter a valid shipping address.')
      return
    }
    if (!auth.user || !auth.profile || missingPersonal) {
      setError('Complete your personal information first.')
      return
    }
    locked.current = true
    setBusy(true)
    try {
      const receipt = await cart.checkout(
        auth.profile,
        differentAddress ? shipping : null,
        differentPayment ? payment : null,
        submission.current,
      )
      // A profile update can fail after the order is already committed. Never resubmit it.
      if (differentAddress && saveAddress) {
        try {
          auth.setProfile(await saveProfile({ ...auth.profile, address: shipping }, 'address'))
        } catch {
          window.location.hash = `/confirmation/${receipt.orderId}?address=unsaved`
          return
        }
      }
      window.location.hash = `/confirmation/${receipt.orderId}`
    } catch (e) {
      setError((e as Error).message)
    } finally {
      locked.current = false
      setBusy(false)
    }
  }
  return (
    <>
      <h1>Checkout</h1>
      <DemoNotice />
      <div className="cart-layout">
        <form onSubmit={submit} noValidate>
          <h2>Customer information</h2>
          <p>
            {auth.profile.firstName} {auth.profile.lastName}
            <br />
            {auth.profile.email || 'No email saved'}
          </p>
          {missingPersonal && (
            <p className="error">
              Complete your{' '}
              <a href="#/account/personal">personal information</a> before
              placing an order.
            </p>
          )}
          <h2>Shipping information</h2>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={differentAddress}
              disabled={!auth.profile.savedProfile?.shipping}
              onChange={(e) => {
                setDifferentAddress(e.target.checked)
                setErrors({})
              }}
            />{' '}
            Use a different shipping address
          </label>
          {differentAddress ? (
            <>
              <AddressFields
                value={address}
                onChange={setAddress}
                errors={errors}
              />
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                />{' '}
                Save this address to my profile after a successful order
              </label>
            </>
          ) : (
            <>
              <address>
                {shipping.street || 'No address saved'}
                <br />
                {shipping.city}, {shipping.province} {shipping.postalCode}
                <br />
                {shipping.country}
              </address>
              <a href="#/account/address">Edit saved address</a>
              {Object.keys(errors).length > 0 && (
                <p className="error">
                  Your saved address is incomplete. Edit it or use a different
                  address.
                </p>
              )}
            </>
          )}
          <h2 className="form-section-heading">Billing and payment</h2>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={differentPayment}
              disabled={!auth.profile.savedProfile?.payment}
              onChange={(e) => {
                setDifferentPayment(e.target.checked)
                if (!e.target.checked) setPayment(auth.profile!.paymentId)
              }}
            />{' '}
            Use a different test payment method
          </label>
          <PaymentField
            value={payment}
            onChange={(id) => {
              setPayment(id)
              setDifferentPayment(true)
            }}
          />
          <h2>Review items</h2>
          <ul className="checkout-lines">
            {cart.lines.map((l) => (
              <li key={l.itemId} className="checkout-line">
                {products.find((p) => p.id === l.itemId) && (
                  <ProductImage
                    product={products.find((p) => p.id === l.itemId)!}
                  />
                )}
                <span>
                  {l.name} × {l.quantity}
                </span>
              </li>
            ))}
          </ul>
          {insufficient.length > 0 && (
            <div className="error" role="alert">
              <p>Insufficient inventory:</p>
              <ul>
                {insufficient.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
              <a href="#/cart">Update your cart</a>
            </div>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="form-actions">
            <button
              className="primary"
              disabled={
                busy || cart.busy || insufficient.length > 0 || missingPersonal
              }
            >
              {busy ? 'Submitting…' : 'Place simulated order'}
            </button>
            <a href="#/cart">Return to cart</a>
          </div>
        </form>
        <CartSummary checkout />
      </div>
    </>
  )
}
