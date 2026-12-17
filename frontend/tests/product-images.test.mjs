import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { createHash } from 'node:crypto'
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
const { productImages, findProductAsset, productImagePath } =
  await import('../src/data/productImages.ts')
const { migrateImageCatalogue } =
  await import('./fixtures/catalogueMigration.ts')
const { filterProducts, emptyFilters } = await import('../src/utils/catalog.ts')
const file = (path) => new URL(`../public${path}`, import.meta.url)
const hash = (path) =>
  createHash('sha256')
    .update(readFileSync(file(path)))
    .digest('hex')

test('all twenty named drinks have unique local images and case-exact existing files', () => {
  assert.equal(productImages.length, 20)
  assert.equal(mockProducts.length, 20)
  assert.equal(new Set(productImages.map((p) => p.path)).size, 20)
  assert.equal(new Set(productImages.map((p) => hash(p.path))).size, 20)
  for (const p of mockProducts) {
    const a = findProductAsset(p.brand, p.name)
    assert.ok(a, `${p.brand} ${p.name}`)
    assert.equal(p.image, a.path)
    assert.ok(existsSync(file(a.path)))
    assert.ok(
      readdirSync(new URL('.', file(a.path))).includes(
        a.path.split('/').at(-1),
      ),
    )
    assert.match(a.path, /^\/images\/products\//)
    assert.ok(!a.path.includes('frontend/public'))
  }
})
test('mislabeled source formats have byte-identical aliases and correct image signatures', () => {
  const aliases = productImages.filter((p) => p.path !== p.originalPath)
  assert.equal(aliases.length, 9)
  for (const p of aliases) {
    assert.equal(hash(p.path), hash(p.originalPath))
    const bytes = readFileSync(file(p.path))
    if (p.path.endsWith('.avif'))
      assert.match(bytes.subarray(4, 32).toString(), /ftypavif/)
    if (p.path.endsWith('.webp'))
      assert.equal(bytes.subarray(8, 12).toString(), 'WEBP')
    if (p.path.endsWith('.jpg')) assert.equal(bytes[0], 255)
  }
})
test('descriptive aliases resolve existing Red Bull history without changing identities', () => {
  assert.equal(
    findProductAsset('Red Bull', 'Yellow Edition').path,
    findProductAsset('Red Bull', 'Tropical').path,
  )
  assert.equal(
    findProductAsset('Red Bull', 'Red Edition').path,
    findProductAsset('Red Bull', 'Watermelon').path,
  )
  const backend = {
    id: 'b1219a49-5d07-437a-a2ce-000000000001',
    brand: 'Monster',
    name: 'Mango Loco',
    image: '/images/product-placeholder.svg',
  }
  const before = { ...backend }
  assert.match(productImagePath(backend), /monster-mango-loco\.jpg$/)
  assert.deepEqual(backend, before)
  assert.equal(findProductAsset('Monster', 'Pipeline Punch'), undefined)
})
test('custom admin image choices remain usable; known originals use the correct extension', () => {
  const mango = mockProducts.find((p) => p.id === 'demo-1')
  assert.equal(
    productImagePath({ ...mango, image: '/uploads/custom.jpg' }),
    '/uploads/custom.jpg',
  )
  const sugarfree = productImages.find(
    (p) => p.brand === 'Red Bull' && p.name === 'Sugarfree',
  )
  assert.equal(
    productImagePath({ ...sugarfree, image: sugarfree.originalPath }),
    sugarfree.path,
  )
})
test('researched nutrition preserves zero and explicit missing values, with working sugar and caffeine filters', () => {
  for (const p of mockProducts) {
    assert.ok(p.sizeMl > 0)
    for (const key of ['sugarG', 'calories', 'sodiumMg'])
      assert.ok(Number.isFinite(p[key]) && p[key] >= 0)
    assert.ok(['Canada', 'U.S.'].includes(p.nutritionMarket))
    assert.ok(
      !/verification|demonstration|sample catalogue|actual can label/i.test(
        p.description,
      ),
    )
  }
  assert.deepEqual(
    mockProducts.filter((p) => p.caffeineMg === null).map((p) => p.id),
    ['demo-celsius-kiwi-guava', 'demo-rockstar-lemonade'],
  )
  const free = filterProducts(
    mockProducts,
    { ...emptyFilters, sugar: 'free' },
    'featured',
  )
  assert.ok(free.length > 0 && free.every((p) => p.sugarG === 0))
  const regular = filterProducts(
    mockProducts,
    { ...emptyFilters, sugar: 'regular' },
    'featured',
  )
  assert.ok(regular.every((p) => p.sugarG > 0))
  assert.ok(regular.some((p) => p.name === 'Recovery Lemonade'))
  assert.ok(
    filterProducts(
      mockProducts,
      { ...emptyFilters, caffeine: 'medium' },
      'featured',
    ).every((p) => p.caffeineMg >= 100 && p.caffeineMg < 160),
  )
})
test('migration updates pictures but preserves stock, prices, custom additions, customers and historical orders', () => {
  const mango = {
    ...mockProducts[0],
    priceCents: 388,
    stock: 9,
    image: '/images/can-placeholder.svg',
    caffeineMg: 160,
  }
  const retired = { ...mango, id: 'demo-4', name: 'Pipeline Punch' }
  const custom = {
    ...mango,
    id: 'demo-product-custom',
    brand: 'Student Brand',
    name: 'Custom Drink',
  }
  const order = {
    id: 'DEMO-1001',
    lines: [{ itemId: 'demo-4', name: 'Pipeline Punch', priceCents: 399 }],
    totalCents: 451,
  }
  const saved = {
    version: 1,
    products: [mango, retired, custom],
    customers: [{ id: 'retained' }],
    orders: [order],
    cart: [
      { itemId: 'demo-1', quantity: 2 },
      { itemId: 'demo-4', quantity: 1 },
    ],
  }
  const before = structuredClone(saved)
  const migrated = migrateImageCatalogue(saved)
  assert.equal(migrated.state.products.length, 21)
  assert.equal(
    migrated.state.products.find((p) => p.id === 'demo-1').priceCents,
    388,
  )
  assert.equal(migrated.state.products.find((p) => p.id === 'demo-1').stock, 9)
  assert.equal(
    migrated.state.products.find((p) => p.id === 'demo-1').caffeineMg,
    mockProducts[0].caffeineMg,
  )
  assert.ok(migrated.state.products.some((p) => p.id === custom.id))
  assert.ok(!migrated.state.products.some((p) => p.id === 'demo-4'))
  assert.deepEqual(migrated.state.cart, [{ itemId: 'demo-1', quantity: 2 }])
  assert.equal(migrated.removedCartItems, true)
  assert.deepEqual(migrated.state.orders, before.orders)
  assert.deepEqual(migrated.state.customers, before.customers)
  assert.deepEqual(saved, before)
  assert.equal(migrateImageCatalogue(migrated.state).state, migrated.state)
})
test('image display bounds leave non-negative margins and preserve full source aspect metadata', () => {
  for (const asset of productImages) {
    assert.ok(asset.width > 0 && asset.height > 0)
    const values = [...asset.inset.matchAll(/([\d.]+)%/g)].map((v) =>
      Number(v[1]),
    )
    assert.equal(values.length, 4)
    assert.ok(values.every((v) => v >= 0 && v < 100))
    assert.ok(values[0] + values[2] < 100)
    assert.ok(values[1] + values[3] < 100)
  }
})

test('the requested five-brand catalogue contains the exact four drinks for each brand', () => {
  const expected = {
    Monster: ['Original', 'Mango Loco', 'Ultra White', 'Ultra Watermelon'],
    'Red Bull': ['Original', 'Sugarfree', 'Watermelon', 'Tropical'],
    Celsius: [
      'Sparkling Orange',
      'Sparkling Watermelon',
      'Sparkling Kiwi Guava',
      'Sparkling Wild Berry',
    ],
    Rockstar: [
      'Original',
      'Pure Zero Silver Ice',
      'Punched Fruit Punch',
      'Recovery Lemonade',
    ],
    Ghost: [
      'Orange Cream',
      'Tropical Mango',
      'Sour Patch Kids Blue Raspberry',
      'Warheads Sour Watermelon',
    ],
  }
  assert.deepEqual(
    [...new Set(mockProducts.map((p) => p.brand))].sort(),
    Object.keys(expected).sort(),
  )
  for (const [brand, names] of Object.entries(expected))
    assert.deepEqual(
      mockProducts
        .filter((p) => p.brand === brand)
        .map((p) => p.name)
        .sort(),
      names.sort(),
    )
  assert.equal(
    mockProducts.find((p) => p.name === 'Sparkling Orange').flavour,
    'Orange',
  )
  assert.equal(
    mockProducts.find((p) => p.name === 'Pure Zero Silver Ice').flavour,
    'Silver Ice',
  )
})
