import { useState, type FormEvent } from 'react'
import type { Product } from '../types'
import { Field } from '../components/FormFields'
import { saveProduct } from '../services/products'
import { useAdmin } from '../context/AdminContext'
interface Draft {
  name: string
  brand: string
  description: string
  category: string
  flavour: string
  price: string
  original: string
  caffeine: string
  sugar: string
  calories: string
  sodium: string
  size: string
  stock: string
  image: string
  featured: boolean
  bestseller: boolean
}
export function ProductEditor({
  product,
  onDone,
}: {
  product?: Product
  onDone: (saved?: boolean) => void
}) {
  const [draft, setDraft] = useState<Draft>({
    name: product?.name ?? '',
    brand: product?.brand ?? '',
    description: product?.description ?? '',
    category: product?.category ?? 'Classic',
    flavour: product?.flavour ?? '',
    price: product ? String(product.priceCents / 100) : '',
    original: product?.originalPriceCents
      ? String(product.originalPriceCents / 100)
      : '',
    caffeine: String(product?.caffeineMg ?? ''),
    sugar: String(product?.sugarG ?? ''),
    calories: String(product?.calories ?? ''),
    sodium: String(product?.sodiumMg ?? ''),
    size: String(product?.sizeMl ?? ''),
    stock: String(product?.stock ?? ''),
    image: product?.image.startsWith('/api/images/') ? '/images/can-placeholder.svg' : product?.image ?? '/images/can-placeholder.svg',
    featured: product?.featured ?? false,
    bestseller: product?.bestseller ?? false,
  })
  const [error, setError] = useState('')
  const set = (key: keyof Draft, value: string) =>
    setDraft({ ...draft, [key]: value })
  const { reload } = useAdmin()
  const [busy, setBusy] = useState(false)
  async function save(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      if (
        !/^\d+(\.\d{1,2})?$/.test(draft.price) ||
        (draft.original && !/^\d+(\.\d{1,2})?$/.test(draft.original))
      )
        throw new Error('Enter prices with at most two decimal places.')
      if ([draft.stock].some((v) => !v.trim()))
        throw new Error(
          'Enter an inventory quantity. Leave unverified size and nutrition fields blank.',
        )
      if (!draft.flavour.trim()) throw new Error('Enter a flavour.')
      const next: Product = {
        id: product?.id ?? '',
        active: product?.active ?? true,
        nutritionMarket: product?.nutritionMarket,
        name: draft.name.trim(),
        brand: draft.brand.trim(),
        description: draft.description.trim(),
        flavour: draft.flavour.trim(),
        priceCents: Math.round(Number(draft.price) * 100),
        originalPriceCents: draft.original
          ? Math.round(Number(draft.original) * 100)
          : null,
        caffeineMg: draft.caffeine.trim() ? Number(draft.caffeine) : null,
        sugarG: draft.sugar.trim() ? Number(draft.sugar) : null,
        calories: draft.calories.trim() ? Number(draft.calories) : null,
        sodiumMg: draft.sodium.trim() ? Number(draft.sodium) : null,
        sizeMl: draft.size.trim() ? Number(draft.size) : null,
        stock: Number(draft.stock),
        image: draft.image.trim(),
        sugarCategory: draft.sugar.trim()
          ? Number(draft.sugar) === 0
            ? 'sugar-free'
            : 'regular'
          : (product?.sugarCategory ?? 'unverified'),
        featured: draft.featured,
        bestseller: draft.bestseller,
        category: draft.category.trim(),
        model: product && product.model !== product.name ? product.model : draft.name.trim(),
        colour: product?.colour ?? '#333333',
        addedAt: product?.addedAt ?? new Date().toISOString().slice(0, 10),
        keywords: product?.keywords ?? [draft.brand, draft.flavour, 'energy'],
      }
      await saveProduct(next, !product)
      await reload()
      onDone(true)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const fields: [keyof Draft, string][] = [
    ['name', 'Product name'],
    ['brand', 'Brand'],
    ['category', 'Category'],
    ['flavour', 'Flavour'],
    ['price', 'Price (CAD)'],
    ['original', 'Original price (CAD)'],
    ['caffeine', 'Caffeine (mg)'],
    ['sugar', 'Sugar (g)'],
    ['calories', 'Calories'],
    ['size', 'Can size (mL)'],
    ['sodium', 'Sodium (mg)'],
    ['stock', 'Inventory quantity'],
    ['image', 'Product image path or HTTPS URL'],
  ]
  return (
    <form className="product-form" onSubmit={save} noValidate>
      <h2>{product ? 'Edit product' : 'Add product'}</h2>
      <div className="form-grid">
        {fields.map(([key, label]) => (
          <Field
            key={key}
            label={label}
            value={String(draft[key])}
            onChange={(v) => set(key, v)}
            required={
              ![
                'original',
                'caffeine',
                'sugar',
                'calories',
                'sodium',
                'size',
              ].includes(key)
            }
            type={
              [
                'caffeine',
                'sugar',
                'calories',
                'size',
                'sodium',
                'stock',
              ].includes(key)
                ? 'number'
                : 'text'
            }
          />
        ))}
        <label className="form-field full-width">
          Description *
          <textarea
            aria-label="Description"
            rows={4}
            required
            value={draft.description}
            onChange={(e) => set('description', e.target.value)}
          />
        </label>
      </div>
      <div className="form-actions">
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={draft.featured}
            onChange={(e) => setDraft({ ...draft, featured: e.target.checked })}
          />{' '}
          Featured
        </label>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={draft.bestseller}
            onChange={(e) =>
              setDraft({ ...draft, bestseller: e.target.checked })
            }
          />{' '}
          Best seller
        </label>
      </div>
      <p className="field-hint">
        Price is the current sale price. Leave original price blank for no
        discount. Nutrition is per can; stock and can size must be whole numbers
        when supplied. Leave unverified size or nutrition blank; do not invent
        values.
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button className="primary" disabled={busy}>Save product</button>
        <button type="button" onClick={() => onDone()}>
          Cancel
        </button>
      </div>
    </form>
  )
}
