import type { Product } from '../types'
import { catalogueBrands } from '../utils/brands'
import { ProductImage } from '../components/ProductCard'
export function BrandsPage({ products }: { products: Product[] }) {
  const brands = catalogueBrands(products)
  return (
    <>
      <h1>Shop by brand</h1>
      <div className="brand-grid">
        {brands.map((entry) => (
          <article className="brand-card" key={entry.brand}>
            <h2>
              <a href={`#/brands/${entry.slug}`}>{entry.name}</a>
            </h2>
            <a
              className="brand-preview"
              href={`#/brands/${entry.slug}`}
              aria-label={`View ${entry.name} drinks`}
            >
              {entry.products.slice(0, 3).map((p) => (
                <ProductImage key={p.id} product={p} />
              ))}
            </a>
            <p>
              {entry.products.length}{' '}
              {entry.products.length === 1 ? 'product' : 'products'}
            </p>
            <a className="primary button-link" href={`#/brands/${entry.slug}`}>
              View drinks
            </a>
          </article>
        ))}
      </div>
      {brands.length === 0 && <p>No brands are currently available.</p>}
    </>
  )
}
