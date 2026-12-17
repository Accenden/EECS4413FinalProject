import { useEffect, useState } from 'react'
import type { Product } from './types'
import { loadProductDetails } from './services/products'
import { useCart } from './context/CartContext'
import { ProductCard, ProductImage, Price } from './components/ProductCard'
import { QuantitySelector } from './components/QuantitySelector'
import { MAX_API_QUANTITY } from './utils/cart'
import { similarProducts } from './utils/catalog'
import { money } from './utils/money'
export function ItemView({
  id,
  products,
  backTo = '/shop',
}: {
  id: string
  products: Product[]
  backTo?: string
}) {
  const selected = products.find((p) => p.id === id)
  const [item, setItem] = useState<Product | null>(null)
  const [error, setError] = useState('')
  const [quantity, setQuantity] = useState(1)
  const cart = useCart()
  useEffect(() => {
    let active = true
    setItem(null)
    setError('')
    setQuantity(1)
    if (selected)
      loadProductDetails(selected)
        .then((p) => {
          if (active) setItem(p)
        })
        .catch((e: Error) => {
          if (active) setError(e.message)
        })
    return () => {
      active = false
    }
  }, [selected])
  const remaining = item
    ? Math.max(0, (item.stock ?? MAX_API_QUANTITY) - cart.quantity(id))
    : 0
  const chosen = Math.max(1, Math.min(quantity, remaining))
  return (
    <>
      <a className="back-link" href={`#${backTo}`}>
        ← Back to shopping
      </a>
      {!selected ? (
        <div className="empty-state">
          <h1>Product not found</h1>
          <p>This product does not exist in the selected catalogue.</p>
        </div>
      ) : error ? (
        <p role="alert" className="error">
          Could not load product: {error}
        </p>
      ) : !item ? (
        <p role="status">Loading product…</p>
      ) : (
        <>
          <div className="product-details">
            <div className="detail-image">
              <ProductImage product={item} />
            </div>
            <section>
              <h1>
                {item.brand} {item.name}
              </h1>
              <p className="muted">
                {item.flavour ?? item.category}
                {item.sizeMl !== null && ` · ${item.sizeMl} mL can`}
              </p>
              <Price product={item} />
              <dl className="specifications">
                <div>
                  <dt>Category</dt>
                  <dd>{item.category}</dd>
                </div>
                {item.model !== item.name && (
                  <div>
                    <dt>Model</dt>
                    <dd>{item.model}</dd>
                  </div>
                )}
                <div>
                  <dt>Flavour</dt>
                  <dd>{item.flavour ?? 'Not available'}</dd>
                </div>
                <div>
                  <dt>Can size</dt>
                  <dd>
                    {item.sizeMl === null
                      ? 'Not available'
                      : `${item.sizeMl} mL`}
                  </dd>
                </div>
                <div>
                  <dt>Caffeine</dt>
                  <dd>
                    {item.caffeineMg === null
                      ? 'Not available'
                      : `${item.caffeineMg} mg`}
                  </dd>
                </div>
                <div>
                  <dt>Inventory</dt>
                  <dd>
                    {item.stock === null
                      ? 'Not available'
                      : `${item.stock} cans · ${cart.quantity(id)} in your cart`}
                  </dd>
                </div>
              </dl>
              <p className="stock">
                {item.stock === null
                  ? 'Availability not available'
                  : item.stock === 0
                    ? 'Sold out'
                    : `${remaining} available to add`}
              </p>
              <div className="purchase-row">
                <QuantitySelector
                  value={chosen}
                  max={remaining}
                  disabled={cart.busy || !cart.ready || remaining <= 0}
                  onChange={setQuantity}
                />
                <button
                  className="primary"
                  disabled={cart.busy || !cart.ready || remaining <= 0}
                  onClick={() => void cart.add(id, chosen)}
                >
                  {item.stock === 0
                    ? 'Sold out'
                    : remaining <= 0
                      ? 'All available cans in cart'
                      : 'Add to cart'}
                </button>
              </div>
              <p className="muted">
                Selected subtotal:{' '}
                {money(item.priceCents * (remaining > 0 ? chosen : 0))} CAD ·
                before estimated tax
              </p>
            </section>
          </div>
          <div className="product-information">
            <section aria-labelledby="description-heading">
              <h2 id="description-heading">Description</h2>
              <p className="description">
                {item.description || 'Description not available.'}
              </p>
            </section>
            <section aria-labelledby="nutrition-heading">
              <h2 className="nutrition-title" id="nutrition-heading">
                Nutrition facts{' '}
                <small>
                  per can
                  {item.nutritionMarket &&
                    ` · ${item.nutritionMarket} formulation`}
                </small>
              </h2>
              <table className="nutrition">
                <tbody>
                  {[
                    ['Calories', item.calories, ''],
                    ['Sugar', item.sugarG, ' g'],
                    ['Sodium', item.sodiumMg, ' mg'],
                  ].map(([label, value, unit]) => (
                    <tr key={String(label)}>
                      <th scope="row">{label}</th>
                      <td>
                        {value === null ? 'Not available' : `${value}${unit}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
          {similarProducts(products, item).length > 0 && (
            <section className="similar-products">
              <h2>Similar products</h2>
              <div className="product-grid">
                {similarProducts(products, item).map((product) => (
                  <ProductCard product={product} key={product.id} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </>
  )
}
