import { useState, useEffect } from 'react'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { loadOrder, loadOrders } from '../services/orders'
import { money } from '../utils/money'
import { ProductImage } from '../components/ProductCard'
import { findProductAsset } from '../data/productImages'
import type { Order } from '../phase2Types'
export function OrderTable({
  orders,
  admin = false,
  reorder = false,
}: {
  orders: Order[]
  admin?: boolean
  reorder?: boolean
}) {
  const [message, setMessage] = useState('')
  const cart = useCart()
  const [repeating, setRepeating] = useState(false)
  async function repeat(order: Order) {
    setRepeating(true)
    // The cookie returned by one line is needed for the next request.
    for (const line of order.lines) {
      if (!(await cart.add(line.itemId, line.quantity))) {
        setMessage('Reorder stopped. Review the items already in your cart.')
        setRepeating(false)
        return
      }
    }
    setRepeating(false)
    setMessage('Items added at current catalogue prices.')
  }
  return (
    <>
      {message && (
        <p role="status">
          {message} <a href="#/cart">View cart</a>
        </p>
      )}
      {orders.length === 0 ? (
        <p>No orders found.</p>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order number</th>
                {admin && <th>Customer</th>}
                <th>Date</th>
                <th>Products</th>
                <th>Quantity</th>
                <th>Total</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>{order.id}</td>
                  {admin && <td>{order.customerName}</td>}
                  <td>
                    {new Date(order.createdAt).toLocaleDateString('en-CA')}
                  </td>
                  <td>
                    <div className="order-thumbnails">
                      {order.lines.map((line) => (
                        <ProductImage
                          key={line.itemId}
                          product={{
                            ...line,
                            image:
                              findProductAsset(line.brand, line.name)?.path ??
                              line.image,
                          }}
                        />
                      ))}
                    </div>
                    {admin
                      ? order.lines
                          .map((l) => `${l.brand} ${l.name}`)
                          .join(', ')
                      : order.lines.length}
                  </td>
                  <td>{order.lines.reduce((sum, l) => sum + l.quantity, 0)}</td>
                  <td>{money(order.totalCents)} CAD</td>
                  <td>{order.status}</td>
                  <td>
                    <a
                      href={`#/${admin ? 'admin/orders' : 'account/orders'}/${order.id}`}
                    >
                      View details
                    </a>
                    {reorder && (
                      <button
                        className="text-button table-action"
                        disabled={cart.busy || repeating || !cart.ready}
                        onClick={() => void repeat(order)}
                      >
                        Reorder
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
export function OrderDetails({ order }: { order: Order }) {
  return (
    <>
      <dl className="order-meta">
        <div>
          <dt>Order number</dt>
          <dd>{order.id}</dd>
        </div>
        <div>
          <dt>Order date</dt>
          <dd>{new Date(order.createdAt).toLocaleString('en-CA')}</dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>{order.status}</dd>
        </div>
        <div>
          <dt>Customer</dt>
          <dd>
            {order.customerName}{order.customerEmail && ` - ${order.customerEmail}`}
          </dd>
        </div>
      </dl>
      <div className="table-scroll">
        <table className="data-table order-lines">
          <thead>
            <tr>
              <th>Product</th>
              <th>Unit price</th>
              <th>Quantity</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {order.lines.map((line) => {
              return (
                <tr key={line.itemId}>
                  <td>
                    <div className="order-product">
                      <ProductImage
                        product={{
                          ...line,
                          image:
                            findProductAsset(line.brand, line.name)?.path ??
                            line.image,
                        }}
                      />
                      <span>
                        {line.brand} {line.name}
                      </span>
                    </div>
                  </td>
                  <td>{money(line.priceCents)}</td>
                  <td>{line.quantity}</td>
                  <td>{money(line.priceCents * line.quantity)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="order-bottom">
        <section>
          <h2>Shipping address</h2>
          <address>
            {order.address.street}
            <br />
            {order.address.city}, {order.address.province}{' '}
            {order.address.postalCode}
            <br />
            {order.address.country}
          </address>
          <h2>Payment</h2>
          <p>Simulated payment approved</p>
        </section>
        <dl className="order-totals">
          <div>
            <dt>Subtotal</dt>
            <dd>{money(order.subtotalCents)}</dd>
          </div>

          <div>
            <dt>Total</dt>
            <dd>{money(order.totalCents)} CAD</dd>
          </div>
        </dl>
      </div>
    </>
  )
}
export function OrderPage({
  id,
  confirmation = false,
}: {
  id: string
  confirmation?: boolean
}) {
  const { user, loading } = useAuth()
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!user) return
    let active = true
    setError('')
    setOrder(null)
    loadOrder(id).then(result => { if (active) setOrder(result) })
      .catch(e => { if (active) setError(e.message) })
    return () => { active = false }
  }, [id, user])
  if (loading || (user && !order && !error)) return <p role="status">Loading order...</p>
  if (error) return <p role="alert">{error}</p>
  if (!order || order.customerId !== user?.id || order.id !== id)
    return (
      <>
        <h1>Order not found</h1>
        <p>This order is not available for this account.</p>
        <a href="#/account/orders">Purchase history</a>
      </>
    )
  return (
    <>
      <h1>{confirmation ? 'Order confirmation' : 'Order details'}</h1>
      {confirmation && (
        <p role="status" className="success">
          Your order is confirmed. No real payment was processed.
        </p>
      )}
      <OrderDetails order={order} />
      <div className="form-actions">
        <a href="#/account/orders">Purchase history</a>
        <a href="#/shop">Continue shopping</a>
      </div>
    </>
  )
}
export function PurchaseHistory() {
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    loadOrders().then(result => { if (active) setOrders(result) })
      .catch(e => { if (active) setError(e.message) })
    return () => { active = false }
  }, [])
  if (error) return <p role="alert">{error}</p>
  if (!orders) return <p role="status">Loading orders...</p>
  return <OrderTable orders={orders} reorder />
}
