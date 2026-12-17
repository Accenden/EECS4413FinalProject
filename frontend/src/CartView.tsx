import type { Product } from './types'
import { useCart } from './context/CartContext'
import { ProductImage } from './components/ProductCard'
import { QuantitySelector } from './components/QuantitySelector'
import { MAX_API_QUANTITY } from './utils/cart'
import { money, toCents } from './utils/money'
export function CartSummary({ checkout = false }: { checkout?: boolean }) {
  const cart = useCart()
  return (
    <aside className="cart-summary">
      <h2>Order summary</h2>
      <dl>
        <div>
          <dt>Subtotal ({cart.count} items)</dt>
          <dd>{money(cart.subtotalCents)}</dd>
        </div>
        <div className="order-total">
          <dt>Total</dt>
          <dd>
            {money(cart.subtotalCents)} <small>CAD</small>
          </dd>
        </div>
      </dl>
      {checkout && (
        <p className="muted">
          This simulated order uses current catalogue prices.
        </p>
      )}
      {!checkout &&
        (cart.lines.length && cart.ready && !cart.busy ? (
          <a className="primary button-link" href="#/checkout">
            Proceed to checkout →
          </a>
        ) : (
          <button className="primary" disabled>
            Proceed to checkout
          </button>
        ))}
    </aside>
  )
}
export function CartView({ products }: { products: Product[] }) {
  const cart = useCart()
  return (
    <>
      <div className="page-title-row">
        <div>
          <h1>
            Shopping cart <span className="muted">({cart.count})</span>
          </h1>
        </div>
        <a href="#/shop">Continue shopping →</a>
      </div>
      {cart.busy && cart.lines.length === 0 ? (
        <p role="status">Loading cart…</p>
      ) : !cart.ready ? (
        <p>Your saved cart could not be loaded. Reload the page to retry.</p>
      ) : (
        <div className="cart-layout">
          <section aria-label="Cart items">
            {cart.lines.length === 0 ? (
              <div className="empty-state">
                <h2>Your cart is empty</h2>
                <p>Browse the catalogue to find your first can.</p>
                <a href="#/shop" className="primary button-link">
                  Browse products
                </a>
              </div>
            ) : (
              <>
                <div className="cart-table-head" aria-hidden="true">
                  <span>Item</span>
                  <span>Quantity</span>
                  <span>Subtotal</span>
                </div>
                {cart.lines.map((line) => {
                  const product = products.find((p) => p.id === line.itemId)
                  return (
                    <article className="cart-item" key={line.itemId}>
                      {product && (
                        <a
                          href={`#/products/${line.itemId}`}
                          aria-label={`View ${line.name}`}
                        >
                          <ProductImage product={product} />
                        </a>
                      )}
                      <div className="cart-item-info">
                        <h2>
                          <a href={`#/products/${line.itemId}`}>
                            {product
                              ? `${product.brand} ${product.name}`
                              : line.name}
                          </a>
                        </h2>
                        <p className="muted">
                          {product?.sizeMl ? `${product.sizeMl} mL · ` : ''}
                          {money(toCents(line.unitPrice))} CAD each
                        </p>
                        <button
                          className="text-button remove-button"
                          disabled={cart.busy || !cart.ready}
                          onClick={() => void cart.remove(line.itemId)}
                          aria-label={`Remove ${line.name}`}
                        >
                          Remove
                        </button>
                      </div>
                      <div className="cart-item-controls">
                        <QuantitySelector
                          label={`Quantity for ${line.name}`}
                          value={line.quantity}
                          max={product?.stock ?? MAX_API_QUANTITY}
                          disabled={cart.busy || !cart.ready}
                          onChange={(quantity) =>
                            void cart.update(line.itemId, quantity)
                          }
                        />
                        <strong>
                          {money(toCents(line.unitPrice) * line.quantity)}
                        </strong>
                      </div>
                    </article>
                  )
                })}
              </>
            )}
          </section>
          <CartSummary />
        </div>
      )}
    </>
  )
}
