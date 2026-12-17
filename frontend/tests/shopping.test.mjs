import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
registerHooks({
  resolve(s, c, next) {
    try {
      return next(s, c)
    } catch (e) {
      if (s.startsWith('.') && !/\.[a-z]+$/.test(s)) return next(`${s}.ts`, c)
      throw e
    }
  },
})
const { mockProducts } = await import('./fixtures/mockProducts.ts')
const { emptyFilters, filterProducts } = await import('../src/utils/catalog.ts')
const { productFlavours, availableFlavours } =
  await import('../src/utils/flavours.ts')
const { catalogueBrands } = await import('../src/utils/brands.ts')
const { migrateImageCatalogue } =
  await import('./fixtures/catalogueMigration.ts')
const filter = (changes = {}) =>
  filterProducts(mockProducts, { ...emptyFilters, ...changes }, 'price-asc')
test('brands derive accurate dynamic counts and independent catalogue scopes', () => {
  const brands = catalogueBrands(mockProducts)
  assert.equal(brands.length, 5)
  for (const { brand, products } of brands) {
    assert.equal(products.length, 4)
    assert.ok(products.every((p) => p.brand === brand))
  }
  assert.equal(
    catalogueBrands([
      ...mockProducts,
      { ...mockProducts[0], id: 'new', brand: 'New Brand' },
    ]).length,
    6,
  )
})
test('every seed has a flavour; multi-category drinks appear once under OR selection', () => {
  assert.ok(mockProducts.every((p) => productFlavours(p).length > 0))
  const flavours = availableFlavours(mockProducts)
  assert.ok(
    [
      'Mango',
      'Watermelon',
      'Berry',
      'Blue Raspberry',
      'Tropical',
      'Kiwi Guava',
      'Citrus',
      'Original',
    ].every((f) => flavours.includes(f)),
  )
  const result = filter({ flavours: ['Mango', 'Tropical', 'Watermelon'] })
  assert.equal(new Set(result.map((p) => p.id)).size, result.length)
  assert.ok(result.some((p) => p.name === 'Mango Loco'))
  assert.ok(
    result.some((p) => p.name === 'Sparkling Watermelon' && p.stock === 0),
  )
  assert.equal(result.filter((p) => p.name === 'Tropical Mango').length, 1)
})
test('flavour OR combines with brand, sugar, price, search and explicit availability using AND', () => {
  assert.deepEqual(
    filter({
      brand: 'Monster',
      flavours: ['Mango', 'Watermelon'],
      sugar: 'free',
    }).map((p) => p.id),
    ['demo-3'],
  )
  assert.deepEqual(
    filter({
      flavours: ['Mango', 'Watermelon'],
      brand: 'Ghost',
      min: '3.99',
      search: 'tropical',
      availability: 'in',
    }).map((p) => p.id),
    ['demo-ghost-tropical-mango'],
  )
  assert.equal(filter({ brand: 'Red Bull', flavours: ['Mango'] }).length, 0)
})
test('sold-out visibility, original merchandising flags and all stock values are retained', () => {
  assert.equal(filter().length, 20)
  assert.deepEqual(
    mockProducts.map((p) => p.stock),
    [24, 30, 12, 0, 40, 18, 16, 8, 24, 14, 0, 11, 36, 22, 19, 9, 15, 7, 20, 10],
  )
  assert.ok(
    filter({ collection: 'featured' }).some(
      (p) => p.id === 'demo-monster-original',
    ),
  )
  assert.ok(filter({ brand: 'Monster' }).some((p) => p.stock === 0))
  assert.ok(filter({ sugar: 'free' }).some((p) => p.id === 'demo-11'))
  assert.ok(
    filter({ caffeine: 'high' }).some((p) => p.id === 'demo-monster-original'),
  )
  assert.ok(filter({ caffeine: '' }).some((p) => p.id === 'demo-11'))
  assert.equal(filter({ availability: 'out' }).length, 2)
})
test('revision-one migration changes metadata without changing stock, prices, cart, orders, or admin image edits', () => {
  const previous = mockProducts.map((p) => ({
    ...p,
    caffeineMg: null,
    image: '/uploads/custom.jpg',
  }))
  const saved = {
    version: 1,
    catalogueRevision: 1,
    products: previous,
    cart: [{ itemId: 'demo-1', quantity: 2 }],
    orders: [{ id: 'retained' }],
    customers: [{ id: 'customer' }],
  }
  const before = structuredClone(saved),
    result = migrateImageCatalogue(saved).state
  assert.deepEqual(saved, before)
  assert.deepEqual(
    result.products.map((p) => p.stock),
    before.products.map((p) => p.stock),
  )
  assert.deepEqual(
    result.products.map((p) => p.priceCents),
    before.products.map((p) => p.priceCents),
  )
  assert.ok(result.products.every((p) => p.image === '/uploads/custom.jpg'))
  assert.deepEqual(result.cart, saved.cart)
  assert.deepEqual(result.orders, saved.orders)
  assert.deepEqual(result.customers, saved.customers)
  assert.equal(result.products[0].caffeineMg, 151)
  assert.equal(migrateImageCatalogue(result).state, result)
})
