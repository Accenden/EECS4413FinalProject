import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'
import { AdminProvider, useAdmin } from '../context/AdminContext'
import { ProductActions, AccountAccess, Fulfillment } from '../components/AdminActions'
import { saveProduct } from '../services/products'
import { money } from '../utils/money'
import { emptySalesFilters, filterOrders } from '../utils/orders'
import { DemoNotice } from '../components/FormFields'
import { ProductImage } from '../components/ProductCard'
import { CustomerEditor } from '../components/CustomerEditor'
import { OrderDetails, OrderTable } from './Orders'
import { SignOutButton } from './AccountPage'
import { ProductEditor } from './ProductEditor'
import { loginUrl } from './AuthPage'
import type { Product } from '../types'
function ProductManagement() {
  const data = useAdmin()
  const [search, setSearch] = useState('')
  const [includeArchived, setIncludeArchived] = useState(false)
  const [editing, setEditing] = useState<Product | 'new' | null>(null)
  const [message, setMessage] = useState('')
  const products = data.products.filter((p) =>
    (p.active || includeArchived) && `${p.brand} ${p.name} ${p.flavour}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  )
  return (
    <>
      <div className="page-title-row">
        <h2>Product management</h2>
        <button
          onClick={() => {
            setEditing('new')
            setMessage('')
          }}
        >
          Add product
        </button>
      </div>
      {message && <p role="status">{message}</p>}
      {editing ? (
        <ProductEditor
          key={editing === 'new' ? 'new' : editing.id}
          product={editing === 'new' ? undefined : editing}
          onDone={(saved) => {
            setEditing(null)
            setMessage(
              saved
                ? 'Product saved. The catalogue is updated.'
                : 'Product editing cancelled.',
            )
          }}
        />
      ) : (
        <>
          <label className="form-field">
            Search products
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <label className="checkbox-label">
            <input type="checkbox" checked={includeArchived} onChange={e => setIncludeArchived(e.target.checked)} />
            Include archived products
          </label>
          <p>{products.length} products</p>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Brand</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="order-product">
                        <ProductImage product={p} />
                        {p.active ? <a href={`#/products/${p.id}`}>{p.name}</a> : <span>{p.name} (archived)</span>}
                      </div>
                    </td>
                    <td>{p.brand}</td>
                    <td>{money(p.priceCents)}</td>
                    <td>{p.stock}</td>
                    <td>
                      <button
                        className="text-button"
                        onClick={() => {
                          setEditing(p)
                          setMessage('')
                        }}
                        aria-label={`Edit ${p.brand} ${p.name}`}
                      >
                        Edit
                      </button>
                      <ProductActions product={p} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {products.length === 0 && <p>No products match your search.</p>}
        </>
      )}
    </>
  )
}
function InventoryRow({ product }: { product: Product }) {
  const [value, setValue] = useState(String(product.stock ?? 0))
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  useEffect(() => setValue(String(product.stock ?? 0)), [product.stock])
  const { reload } = useAdmin()
  const [busy, setBusy] = useState(false)
  async function change(stock: number) {
    if (busy) return
    setError('')
    setNotice('')
    setBusy(true)
    try {
      if (!Number.isSafeInteger(stock) || stock < 0) throw new Error('Enter a whole stock quantity.')
      await saveProduct({ ...product, stock })
      await reload()
      setNotice('Stock saved.')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  function save(event: FormEvent) {
    event.preventDefault()
    void change(value.trim() ? Number(value) : NaN)
  }
  return (
    <tr
      className={
        product.stock !== null && product.stock <= 5 ? 'low-stock' : ''
      }
    >
      <td>
        <div className="order-product">
          <ProductImage product={product} />
          <span>
            {product.brand} {product.name}
          </span>
        </div>
      </td>
      <td>{product.stock}</td>
      <td>
        {product.stock === 0
          ? 'Sold out'
          : (product.stock ?? 0) <= 5
            ? 'Low stock'
            : 'In stock'}
      </td>
      <td>
        <form className="stock-controls" onSubmit={save} noValidate>
          <button
            type="button"
            disabled={busy || product.stock === 0}
            aria-label={`Decrease stock for ${product.name}`}
            onClick={() => void change((product.stock ?? 0) - 1)}
          >
            −
          </button>
          <input
            type="number"
            min="0"
            step="1"
            aria-label={`Stock for ${product.name}`}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <button
            type="button"
            aria-label={`Increase stock for ${product.name}`}
            disabled={busy}
            onClick={() => void change((product.stock ?? 0) + 1)}
          >
            +
          </button>
          <button disabled={busy}>Save stock</button>
        </form>
        {notice && (
          <span role="status" className="field-hint">
            {notice}
          </span>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </td>
    </tr>
  )
}
function InventoryManagement() {
  const data = useAdmin()
  return (
    <>
      <h2>Inventory management</h2>
      <p>
        Low stock means 1–5 cans. Changes affect the store catalogue and
        checkout immediately.
      </p>
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Product / brand</th>
              <th>Quantity</th>
              <th>Availability</th>
              <th>Update quantity</th>
            </tr>
          </thead>
          <tbody>
            {data.products.map((p) => (
              <InventoryRow product={p} key={p.id} />
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
function CustomerManagement({ id }: { id?: string }) {
  const data = useAdmin()
  const [search, setSearch] = useState('')
  if (id) {
    const customer = data.customers.find((c) => c.id === id && c.role === 'customer')
    if (!customer) return <p>Customer not found.</p>
    return (
      <>
        <a href="#/admin/customers">← Customers</a>
        <h2>Customer details</h2>
        <p>
          {customer.username} · {customer.role}
        </p>
        <AccountAccess customer={customer} />
        <CustomerEditor customer={customer} key={customer.id} onSaved={() => void data.reload()} />
        <h2 className="form-section-heading">Purchase history</h2>
        <OrderTable orders={data.orders.filter(o => o.customerId === customer.id)} admin />
      </>
    )
  }
  const customers = data.customers.filter(
    (c) =>
      c.role === 'customer' &&
      `${c.firstName} ${c.lastName} ${c.email} ${c.username}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  )
  return (
    <>
      <h2>Customer management</h2>
      <label className="form-field">
        Search customers by name or email
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <p>{customers.length} customers</p>
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Username</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id}>
                <td>
                  {c.firstName} {c.lastName}
                </td>
                <td>{c.email || 'Not provided'}</td>
                <td>{c.username}</td>
                <td>
                  <a href={`#/admin/customers/${c.id}`}>View customer</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {customers.length === 0 && <p>No customers match.</p>}
    </>
  )
}
function SalesHistory() {
  const data = useAdmin()
  const [filters, setFilters] = useState({ ...emptySalesFilters })
  const orders = filterOrders(data.orders, filters)
  return (
    <>
      <h2>Sales history</h2>
      <div className="sales-filters">
        <label className="form-field">
          Customer
          <input
            value={filters.customer}
            onChange={(e) =>
              setFilters({ ...filters, customer: e.target.value })
            }
          />
        </label>
        <label className="form-field">
          Product
          <input
            value={filters.product}
            onChange={(e) =>
              setFilters({ ...filters, product: e.target.value })
            }
          />
        </label>
        <label className="form-field">
          Order date
          <input
            type="date"
            value={filters.date}
            onChange={(e) => setFilters({ ...filters, date: e.target.value })}
          />
        </label>
        <label className="form-field">
          From date
          <input
            type="date"
            value={filters.from}
            onChange={(e) => setFilters({ ...filters, from: e.target.value })}
          />
        </label>
        <label className="form-field">
          To date
          <input
            type="date"
            value={filters.to}
            onChange={(e) => setFilters({ ...filters, to: e.target.value })}
          />
        </label>
        <label className="form-field">
          Order status
          <select
            aria-label="Order status"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          >
            <option value="">All statuses</option>
            {['Processing', 'Shipped', 'Delivered', 'Cancelled'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      {filters.from && filters.to && filters.from > filters.to && (
        <p className="error">From date must be on or before To date.</p>
      )}
      <button onClick={() => setFilters({ ...emptySalesFilters })}>
        Clear filters
      </button>
      <p className="results-note" role="status">
        {orders.length} orders
      </p>
      <OrderTable orders={orders} admin />
    </>
  )
}
function Overview() {
  const data = useAdmin()
  const low = data.products.filter(
    (p) => (p.stock ?? 0) > 0 && (p.stock ?? 0) <= 5,
  )
  const sold = data.products.filter((p) => p.stock === 0)
  const stats = [
    [
      'Total sales',
      `${money(data.orders.filter(o => o.status !== 'Cancelled').reduce((sum, o) => sum + o.totalCents, 0))} CAD`,
    ],
    ['Total orders', data.orders.length],
    [
      'Total customers',
      data.customers.filter((c) => c.role === 'customer').length,
    ],
    ['Total products', data.products.length],
    ['Low-stock products', low.length],
    ['Sold-out products', sold.length],
  ]
  return (
    <>
      <h2>Dashboard overview</h2>
      <p className="muted">
        Total sales exclude cancelled orders.
      </p>
      <dl className="dashboard-summary">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {low.length > 0 && (
        <p>
          Low stock:{' '}
          {low.map((p) => `${p.brand} ${p.name} (${p.stock})`).join(', ')}
        </p>
      )}
      <h2>Recent orders</h2>
      <OrderTable orders={data.orders.slice(0, 5)} admin />
    </>
  )
}
export function AdminPage({ path, refresh }: { path: string; refresh: () => Promise<void> }) {
  const auth = useAuth()
  useEffect(() => {
    if (!auth.loading && auth.user && auth.user.role !== 'admin')
      window.location.hash = '/account'
  }, [auth.loading, auth.user])
  if (auth.loading) return <p role="status">Checking access…</p>
  if (!auth.user)
    return (
      <>
        <h1>Administrator sign-in required</h1>
        <a href={loginUrl('/admin')}>Sign in</a>
      </>
    )
  if (auth.user.role !== 'admin')
    return (
      <p role="alert">
        Administrator access is unavailable for this account. Returning to your
        account.
      </p>
    )
  const section = path.split('/')[2] || 'overview'
  const id = path.split('/')[3]
  return (
    <AdminProvider key={auth.user.id + section} refresh={refresh} section={section}>
      <AdminSections section={section} id={id} />
    </AdminProvider>
  )
}

function AdminSections({ section, id }: { section: string; id?: string }) {
  const data = useAdmin()
  const order =
    section === 'orders' ? data.orders.find((o) => o.id === id) : null
  return (
    <>
      <h1>Administration</h1>
      <DemoNotice />
      <div className="admin-layout">
        <nav className="section-nav" aria-label="Admin sections">
          {[
            ['overview', 'Overview'],
            ['products', 'Products'],
            ['inventory', 'Inventory'],
            ['customers', 'Customers'],
            ['sales', 'Sales history'],
          ].map(([value, label]) => (
            <a
              key={value}
              href={`#/admin/${value}`}
              aria-current={section === value ? 'page' : undefined}
            >
              {label}
            </a>
          ))}
          <SignOutButton />
        </nav>
        <section className="admin-content">
          {section === 'overview' ? (
            <Overview />
          ) : section === 'products' ? (
            <ProductManagement />
          ) : section === 'inventory' ? (
            <InventoryManagement />
          ) : section === 'customers' ? (
            <CustomerManagement id={id} />
          ) : section === 'sales' ? (
            <SalesHistory />
          ) : section === 'orders' ? (
            order ? (
              <>
                <a href="#/admin/sales">← Sales history</a>
                <h2>Order details</h2>
                <OrderDetails order={order} />
                <Fulfillment order={order} />
              </>
            ) : (
              <p>Order not found.</p>
            )
          ) : (
            <p>Admin section not found.</p>
          )}
        </section>
      </div>
    </>
  )
}
