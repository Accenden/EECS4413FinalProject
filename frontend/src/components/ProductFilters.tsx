import type { Product } from '../types'
import type { Filters } from '../utils/catalog'
import { availableFlavours } from '../utils/flavours'
interface Props {
  products: Product[]
  lockedBrand?: string
  value: Filters
  onChange: (value: Filters) => void
  onClear: () => void
}
export function ProductFilters({
  products,
  lockedBrand,
  value,
  onChange,
  onClear,
}: Props) {
  const categories = [...new Set(products.map((p) => p.category))].sort()
  const brands = [...new Set(products.map((p) => p.brand))].sort()
  const flavours = availableFlavours(products)
  function set(key: keyof Filters, next: string | boolean) {
    onChange({ ...value, [key]: next })
  }
  return (
    <aside className="filter-panel" aria-label="Product filters">
      <div className="filter-heading">
        <h2>Filters</h2>
        <button className="text-button" onClick={onClear}>
          Clear all filters
        </button>
      </div>
      <label>
        Brand
        <select
          id="brand-filter"
          disabled={Boolean(lockedBrand)}
          aria-label="Brand"
          value={value.brand}
          onChange={(e) => set('brand', e.target.value)}
        >
          <option value="">All brands</option>
          {brands.map((brand) => (
            <option key={brand}>{brand}</option>
          ))}
        </select>
      </label>
      {products.some((p) => p.flavour === null) && (
        <label>
          Category
          <select
            aria-label="Category"
            value={value.category}
            onChange={(e) => set('category', e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>
      )}
      <fieldset className="sidebar-flavours">
        <legend>Flavour</legend>
        <details>
          <summary>
            {value.flavours.length
              ? `${value.flavours.length} flavour${value.flavours.length === 1 ? '' : 's'} selected`
              : 'All flavours'}
          </summary>
          <div className="flavour-checkboxes">
            {flavours.map((flavour) => (
              <label key={flavour}>
                <input
                  type="checkbox"
                  checked={value.flavours.includes(flavour)}
                  onChange={() =>
                    onChange({
                      ...value,
                      flavours: value.flavours.includes(flavour)
                        ? value.flavours.filter((f) => f !== flavour)
                        : [...value.flavours, flavour],
                    })
                  }
                />
                {flavour}
              </label>
            ))}
          </div>
        </details>
        {value.flavours.length > 0 && (
          <ul className="selected-flavours">
            {value.flavours.map((flavour) => (
              <li key={flavour}>
                {flavour}
                <button
                  className="text-button"
                  type="button"
                  aria-label={`Remove ${flavour} flavour`}
                  onClick={() =>
                    onChange({
                      ...value,
                      flavours: value.flavours.filter((f) => f !== flavour),
                    })
                  }
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </fieldset>
      <label>
        Caffeine
        <select
          aria-label="Caffeine"
          value={value.caffeine}
          onChange={(e) => set('caffeine', e.target.value)}
        >
          <option value="">Any caffeine level</option>
          <option value="low">Low · under 100 mg</option>
          <option value="medium">Medium · 100–159 mg</option>
          <option value="high">High · 160 mg or more</option>
        </select>
      </label>
      <label>
        Sugar
        <select
          aria-label="Sugar"
          value={value.sugar}
          onChange={(e) => set('sugar', e.target.value)}
        >
          <option value="">Any sugar content</option>
          <option value="free">Sugar-free</option>
          <option value="regular">Regular</option>
        </select>
      </label>
      <fieldset>
        <legend>Price range (CAD)</legend>
        <div className="price-inputs">
          <label>
            <span className="sr-only">Minimum price</span>
            <input
              type="number"
              min="0"
              step="1"
              placeholder="Min"
              value={value.min}
              onChange={(e) => set('min', e.target.value)}
            />
          </label>
          <span>–</span>
          <label>
            <span className="sr-only">Maximum price</span>
            <input
              type="number"
              min="0"
              step="1"
              placeholder="Max"
              value={value.max}
              onChange={(e) => set('max', e.target.value)}
            />
          </label>
        </div>
      </fieldset>
      {value.min && value.max && Number(value.min) > Number(value.max) && (
        <p className="error">Minimum price exceeds maximum price.</p>
      )}
      <label>
        Availability
        <select
          aria-label="Availability"
          value={value.availability}
          onChange={(e) => set('availability', e.target.value)}
        >
          <option value="">All availability</option>
          <option value="in">In stock</option>
          <option value="out">Sold out</option>
        </select>
      </label>
      <label className="checkbox-label">
        <input
          type="checkbox"
          checked={value.offers}
          onChange={(e) => set('offers', e.target.checked)}
        />{' '}
        Special offers only
      </label>
    </aside>
  )
}
