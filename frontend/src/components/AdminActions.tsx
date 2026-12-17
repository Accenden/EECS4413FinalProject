import { useState } from 'react'
import { useAdmin } from '../context/AdminContext'
import { archiveProduct, saveProduct, stockHistory } from '../services/products'
import { updateStatus } from '../services/orders'
import { setAccess } from '../services/profiles'
import type { Product } from '../types'
import type { Order, Customer } from '../phase2Types'

function Action({ label, action }: { label: string; action: () => Promise<unknown> }) {
  const { reload } = useAdmin()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function run() {
    setBusy(true)
    setError('')
    try {
      await action()
      await reload()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return <>
    <button type="button" disabled={busy} onClick={() => void run()}>{label}</button>
    {error && <p role="alert">{error}</p>}
  </>
}

export function ProductActions({ product }: { product: Product }) {
  const [history, setHistory] = useState<Awaited<ReturnType<typeof stockHistory>>>()
  const [error, setError] = useState('')
  return <>
    {product.active
      ? <Action label="Archive" action={() => archiveProduct(product.id)} />
      : <Action label="Restore" action={() => saveProduct({ ...product, active: true })} />}
    <details onToggle={event => {
      if (event.currentTarget.open) {
        setError('')
        stockHistory(product.id).then(setHistory).catch(e => setError(e.message))
      }
    }}>
      <summary>Stock history</summary>
      {error && <p role="alert">{error}</p>}
      {history?.map((row, i) => <p key={i}>{new Date(row.changedAt).toLocaleString()} · {row.stock} cans · {row.active ? 'Active' : 'Archived'}</p>)}
    </details>
  </>
}

export function AccountAccess({ customer }: { customer: Customer }) {
  return <Action label={customer.enabled ? 'Disable account' : 'Enable account'}
    action={() => setAccess(customer.id, !customer.enabled)} />
}

export function Fulfillment({ order }: { order: Order }) {
  return <div className="form-actions">
    {order.status === 'Processing' && <>
      <Action label="Mark shipped" action={() => updateStatus(order.id, 'SHIPPED')} />
      <Action label="Cancel order" action={() => updateStatus(order.id, 'CANCELLED')} />
    </>}
    {order.status === 'Shipped' &&
      <Action label="Mark delivered" action={() => updateStatus(order.id, 'DELIVERED')} />}
  </div>
}
