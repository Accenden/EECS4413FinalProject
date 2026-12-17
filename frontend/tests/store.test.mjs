import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (error) {
      if (specifier.startsWith('.') && !/\.[a-z]+$/.test(specifier))
        return next(`${specifier}.ts`, context)
      throw error
    }
  },
})
const { mockProducts } = await import('./fixtures/mockProducts.ts')
const { caffeineRange, emptyFilters, filterProducts, similarProducts } =
  await import('../src/utils/catalog.ts')
import { restoreCart, validQuantity } from '../src/utils/cart.ts'
import { estimatedTax, money, toCents } from '../src/utils/money.ts'

const filter = (changes = {}, sort = 'featured') =>
  filterProducts(mockProducts, { ...emptyFilters, ...changes }, sort)

test('sample catalogue has 20 unique IDs and valid prices and inventory', () => {
  assert.equal(mockProducts.length, 20)
  assert.equal(new Set(mockProducts.map((p) => p.id)).size, 20)
  assert.ok(
    mockProducts.every(
      (p) =>
        Number.isInteger(p.priceCents) &&
        p.priceCents > 0 &&
        Number.isInteger(p.stock) &&
        p.stock >= 0,
    ),
  )
})
test('search ignores case and searches brand, flavour and keywords together', () => {
  assert.equal(filter({ search: '  MONSTER mango  ' })[0].name, 'Mango Loco')
  assert.ok(filter({ search: 'zero' }).length > 0)
  assert.equal(filter({ search: 'no-such-product' }).length, 0)
})
test('caffeine range boundaries are consistent and do not overlap', () => {
  assert.deepEqual([0, 99, 100, 159, 160, 300].map(caffeineRange), [
    'low',
    'low',
    'medium',
    'medium',
    'high',
    'high',
  ])
})
test('search, multiple filters and price sorting compose', () => {
  const known = mockProducts.map((p) => ({
    ...p,
    caffeineMg: ['demo-2', 'demo-3'].includes(p.id) ? 150 : null,
  }))
  const result = filterProducts(
    known,
    {
      ...emptyFilters,
      search: 'Monster',
      sugar: 'free',
      caffeine: 'medium',
      availability: 'in',
      min: '3',
      max: '4',
    },
    'price-desc',
  )
  assert.deepEqual(
    result.map((p) => p.id),
    ['demo-3', 'demo-2'],
  )
})
test('brand, flavour, offers and stock filters compose', () => {
  assert.deepEqual(
    filter({
      brand: 'Monster',
      flavours: ['Mango'],
      offers: true,
      availability: 'in',
    }).map((p) => p.id),
    ['demo-1'],
  )
  assert.ok(filter({ availability: 'out' }).every((p) => p.stock === 0))
})
test('price range boundaries include exact prices and impossible ranges return none', () => {
  assert.ok(
    filter({ min: '3.49', max: '3.49' }).every((p) => p.priceCents === 349),
  )
  assert.equal(filter({ min: '5', max: '2' }).length, 0)
})
test('each price and alphabetical sort orders the results correctly', () => {
  for (const [sort, compare] of [
    ['price-asc', (a, b) => a.priceCents - b.priceCents],
    ['price-desc', (a, b) => b.priceCents - a.priceCents],
    ['name-asc', (a, b) => a.name.localeCompare(b.name)],
    ['name-desc', (a, b) => b.name.localeCompare(a.name)],
  ]) {
    const result = filter({}, sort)
    assert.ok(
      result.slice(1).every((p, i) => compare(result[i], p) <= 0),
      sort,
    )
  }
})
test('collections have the requested attributes and newest dates come first', () => {
  assert.ok(filter({ collection: 'featured' }).every((p) => p.featured))
  assert.ok(filter({ collection: 'best' }).every((p) => p.bestseller))
  assert.ok(
    filter({ collection: 'offers' }).every(
      (p) => p.originalPriceCents !== null,
    ),
  )
  const newest = filter({ collection: 'new' }, 'newest')
  assert.equal(newest.length, 4)
  assert.ok(newest.slice(1).every((p, i) => newest[i].addedAt >= p.addedAt))
})
test('unknown API specifications do not match known stock or nutrition filters', () => {
  const unknown = {
    ...mockProducts[0],
    stock: null,
    sugarG: null,
    sugarCategory: 'unverified',
    caffeineMg: null,
    flavour: null,
  }
  for (const changes of [
    { availability: 'in' },
    { sugar: 'free' },
    { caffeine: 'low' },
    { flavours: ['Mango'] },
  ]) {
    assert.equal(
      filterProducts([unknown], { ...emptyFilters, ...changes }, 'featured')
        .length,
      0,
    )
  }
})
test('similar products exclude current item and match brand or flavour', () => {
  const product = mockProducts[0]
  const result = similarProducts(mockProducts, product)
  assert.ok(result.length > 0 && result.length <= 4)
  assert.ok(
    result.every(
      (p) =>
        p.id !== product.id &&
        (p.brand === product.brand || p.flavour === product.flavour),
    ),
  )
})
test('quantity must be a positive integer within inventory', () => {
  assert.equal(validQuantity(1, 24), true)
  assert.equal(validQuantity(24, 24), true)
  for (const quantity of [0, -1, 1.5, 25, NaN, Infinity])
    assert.equal(validQuantity(quantity, 24), false)
  assert.equal(validQuantity(1, 0), false)
})
test('restoration safely handles corrupt and malformed browser data', () => {
  for (const raw of [
    null,
    '{',
    '{}',
    'null',
    '[null,{},1,{"itemId":"demo-1","quantity":1.5}]',
  ])
    assert.deepEqual(restoreCart(raw, mockProducts), [])
})
test('restoration merges duplicates, caps stock and drops unknown and sold-out products', () => {
  const raw = JSON.stringify([
    { itemId: 'demo-1', quantity: 20 },
    { itemId: 'demo-1', quantity: 20 },
    { itemId: 'demo-4', quantity: 1 },
    { itemId: 'missing', quantity: 1 },
    { itemId: 'demo-2', quantity: -1 },
    { itemId: 'demo-5', quantity: 2 },
  ])
  assert.deepEqual(restoreCart(raw, mockProducts), [
    { itemId: 'demo-1', quantity: 24 },
    { itemId: 'demo-5', quantity: 2 },
  ])
})
test('money uses integer cents and rounds Ontario HST once per subtotal', () => {
  const subtotal = 399 * 2 + 349
  assert.equal(subtotal, 1147)
  assert.equal(estimatedTax(subtotal), 149)
  assert.equal(subtotal + estimatedTax(subtotal), 1296)
  assert.equal(estimatedTax(0), 0)
  assert.equal(toCents(19.95), 1995)
  assert.equal(toCents(0.1) + toCents(0.2), 30)
  assert.equal(money(1296), '$12.96')
})
