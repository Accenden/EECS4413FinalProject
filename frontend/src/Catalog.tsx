import { useState } from 'react'
import type { Product } from './types'
import { emptyFilters, filterProducts, type Filters } from './utils/catalog'
import { ProductCard } from './components/ProductCard'
import { ProductFilters } from './components/ProductFilters'
import { FlavourModal } from './components/FlavourModal'
import { brandName } from './utils/brands'
export interface CatalogueView {
  filters: Filters
  sort: string
}
export function newCatalogueView(brand = ''): CatalogueView {
  return {
    filters: { ...emptyFilters, flavours: [], brand },
    sort: 'featured',
  }
}
interface Props {
  products: Product[]
  brand?: string
  view: CatalogueView
  onChange: (view: CatalogueView) => void
}
const collections = [
  ['all', 'All drinks'],
  ['featured', 'Featured'],
  ['best', 'Best sellers'],
  ['new', 'New arrivals'],
  ['offers', 'Special offers'],
]
export function Catalog({ products, brand, view, onChange }: Props) {
  const [mobileFilters, setMobileFilters] = useState(false)
  const [flavourOpen, setFlavourOpen] = useState(false)
  const scopedProducts = brand
    ? products.filter((p) => p.brand === brand)
    : products
  const filters = { ...view.filters, brand: brand ?? view.filters.brand }
  const sort = view.sort
  const setFilters = (next: Filters) => onChange({ ...view, filters: next })
  const setSort = (next: string) => onChange({ ...view, sort: next })
  const results = filterProducts(scopedProducts, filters, sort)
  const clear = () =>
    onChange({
      ...view,
      filters: { ...emptyFilters, flavours: [], brand: brand ?? '' },
    })
  return (
    <>
      {brand && (
        <div className="brand-breadcrumb">
          <a href="#/brands">← Back to all brands</a>
          <a href="#/shop">Full catalogue</a>
        </div>
      )}
      <div className="search-row">
        <label className="search-field">
          <svg
            aria-hidden="true"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <circle cx="10" cy="10" r="6" />
            <path d="m15 15 5 5" />
          </svg>
          <span className="sr-only">Search products</span>
          <input
            type="search"
            placeholder="Search by name, brand or flavour"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </label>
        {filters.search && (
          <button
            className="secondary"
            onClick={() => setFilters({ ...filters, search: '' })}
          >
            Clear search
          </button>
        )}
      </div>
      <div className="page-title-row">
        <div>
          <h1>{brand ? brandName(brand) : 'Shop Energy Drinks'}</h1>
        </div>
      </div>
      <div className="collections" role="group" aria-label="Collections">
        {collections.map(([value, label]) => (
          <button
            key={value}
            aria-pressed={filters.collection === value}
            onClick={() => setFilters({ ...filters, collection: value })}
          >
            {label}
          </button>
        ))}
        <button
          aria-haspopup="dialog"
          aria-expanded={flavourOpen}
          onClick={() => setFlavourOpen(true)}
        >
          Shop by flavour
        </button>
      </div>
      <button
        className="mobile-filter-toggle secondary"
        aria-expanded={mobileFilters}
        onClick={() => setMobileFilters(!mobileFilters)}
      >
        {mobileFilters ? 'Hide filters' : 'Show filters'}
      </button>
      <div className={`catalog-layout ${mobileFilters ? 'filters-open' : ''}`}>
        <ProductFilters
          products={scopedProducts}
          lockedBrand={brand}
          value={filters}
          onChange={setFilters}
          onClear={clear}
        />
        <section className="catalog-results" aria-label="Products">
          <div className="results-toolbar">
            <p role="status">
              <strong>{results.length}</strong>{' '}
              {results.length === 1 ? 'product' : 'products'}
              <span className="muted"> · prices in CAD</span>
            </p>
            <label className="sort-label">
              Sort by
              <select
                aria-label="Sort by"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="featured">Featured first</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="name-asc">Name: A–Z</option>
                <option value="name-desc">Name: Z–A</option>
                <option value="newest">Newest arrivals</option>
              </select>
            </label>
          </div>
          {results.length ? (
            <div className="product-grid">
              {results.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h2>No products match</h2>
              <p>Try another search or clear your filters.</p>
              <button className="primary" onClick={clear}>
                Reset search and filters
              </button>
            </div>
          )}
        </section>
      </div>
      {flavourOpen && (
        <FlavourModal
          products={scopedProducts}
          filters={filters}
          sort={sort}
          onClose={() => setFlavourOpen(false)}
          onApply={(flavours) => {
            setFilters({ ...filters, flavours })
            setFlavourOpen(false)
          }}
        />
      )}
    </>
  )
}
