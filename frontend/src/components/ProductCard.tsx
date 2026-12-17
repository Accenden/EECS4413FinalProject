import { useState, type CSSProperties } from 'react'
import { findProductAsset, productImagePath } from '../data/productImages'
import type { Product } from '../types'
import { money } from '../utils/money'
import { useCart } from '../context/CartContext'
type ImageProduct = Pick<Product, 'brand' | 'name' | 'image'> &
  Partial<Pick<Product, 'flavour' | 'colour'>>
export function ProductImage({ product }: { product: ImageProduct }) {
  const source = productImagePath(product)
  const [failedSource, setFailedSource] = useState<string | null>(null)
  const image = failedSource === source ? '/images/can-placeholder.svg' : source
  const placeholder = image.includes('placeholder.svg')
  const asset = findProductAsset(product.brand, product.name)
  const style =
    asset?.path === image
      ? ({ objectViewBox: asset.inset } as CSSProperties)
      : undefined
  return (
    <div
      className={`product-image${placeholder ? '' : ' product-image--photo'}`}
    >
      <img
        src={image}
        alt={`${product.brand} ${product.name}${placeholder ? ' — image unavailable' : ' energy drink can'}`}
        loading="lazy"
        style={style}
        onError={() => setFailedSource(source)}
      />
      {placeholder && (
        <span className="illustration-label">
          {product.brand}
          <small>{product.flavour ?? 'Energy drink'}</small>
        </span>
      )}
    </div>
  )
}
export function Price({ product }: { product: Product }) {
  return (
    <span className="price">
      {money(product.priceCents)}
      {product.originalPriceCents !== null && (
        <del>{money(product.originalPriceCents)}</del>
      )}
      <small> CAD</small>
    </span>
  )
}
export function ProductCard({ product }: { product: Product }) {
  const cart = useCart()
  const remaining =
    product.stock === null
      ? null
      : Math.max(0, product.stock - cart.quantity(product.id))
  const unavailable = remaining !== null && remaining <= 0
  return (
    <article className="product-card">
      <a
        className="image-link"
        href={`#/products/${product.id}`}
        aria-label={`View ${product.brand} ${product.name}`}
      >
        <ProductImage product={product} />
      </a>
      <div className="product-copy">
        <h3>
          <a href={`#/products/${product.id}`}>
            {product.brand} {product.name}
          </a>
        </h3>
        <p className="muted product-meta">
          {product.sizeMl !== null
            ? `${product.sizeMl} mL`
            : product.category === 'Energy drinks'
              ? 'Energy drink'
              : product.category}
          {product.flavour !== null && ` · ${product.flavour}`}
        </p>
        <Price product={product} />
        <p className={`stock ${product.stock === 0 ? 'sold-out' : ''}`}>
          {product.stock === null
            ? 'Stock not supplied'
            : product.stock === 0
              ? 'Sold out'
              : remaining === 0
                ? 'All available cans in cart'
                : 'In stock'}
        </p>
        <button
          className="add-button"
          disabled={cart.busy || !cart.ready || unavailable}
          onClick={() => void cart.add(product.id)}
        >
          {product.stock === 0
            ? 'Sold out'
            : unavailable
              ? 'Limit reached'
              : 'Add to cart'}
        </button>
      </div>
    </article>
  )
}
