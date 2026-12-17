import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
// Node 24 strips TypeScript; resolve the same extensionless source imports that Vite supports.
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
const { createDemoStore, DEMO_STORAGE_KEY, DEMO_CART_KEY, validateProduct } =
  await import('./fixtures/demoStore.ts')
const { validateRegistration, validateAddress } =
  await import('../src/utils/validation.ts')
const { filterOrders, emptySalesFilters, orderDay } =
  await import('../src/utils/orders.ts')
function setup() {
  const saved = new Map()
  const storage = {
    getItem: (k) => saved.get(k) ?? null,
    setItem: (k, v) => saved.set(k, v),
  }
  return { store: createDemoStore(storage), storage, saved }
}
const quote = (store) =>
  store.getSnapshot().cart.map((l) => ({
    ...l,
    priceCents: store.getSnapshot().products.find((p) => p.id === l.itemId)
      .priceCents,
  }))
const purchase = (
  store,
  key = 'one',
  method = 'demo-approved',
  address = store.customer('demo-customer').address,
  save = false,
) => store.checkout('demo-customer', address, method, key, quote(store), save)

test('migration preserves the Phase 1 guest cart and recomputes current prices', () => {
  const storage = {
    getItem: (key) =>
      key === DEMO_CART_KEY ? '[{"itemId":"demo-1","quantity":2}]' : null,
    setItem: () => {},
  }
  const store = createDemoStore(storage)
  assert.deepEqual(store.getSnapshot().cart, [
    { itemId: 'demo-1', quantity: 2 },
  ])
})
test('rejected payment leaves stock, cart, history and totals unchanged', () => {
  const { store } = setup()
  store.changeCart('add', 'demo-1', 2)
  const before = structuredClone(store.getSnapshot())
  assert.throws(() => purchase(store, 'reject', 'demo-declined'), {
    message: 'Credit Card Authorization Failed.',
  })
  assert.deepEqual(store.getSnapshot(), before)
})
test('accepted payment atomically clears cart, reduces stock and records exact totals', () => {
  const { store, saved } = setup()
  store.changeCart('add', 'demo-1', 2)
  store.changeCart('add', 'demo-2', 1)
  const order = purchase(store)
  assert.equal(order.subtotalCents, 1147)
  assert.equal(order.taxCents, 149)
  assert.equal(order.totalCents, 1296)
  assert.equal(
    store.getSnapshot().products.find((p) => p.id === 'demo-1').stock,
    22,
  )
  assert.equal(store.getSnapshot().orders.length, 1)
  assert.deepEqual(store.getSnapshot().cart, [])
  const persisted = JSON.parse(saved.get(DEMO_STORAGE_KEY))
  assert.equal(persisted.orders[0].id, order.id)
  assert.deepEqual(persisted.cart, [])
})
test('same submission identifier cannot create duplicate orders, even after reload', () => {
  const { store, storage } = setup()
  store.changeCart('add', 'demo-1', 1)
  const expected = quote(store)
  const address = store.customer('demo-customer').address
  const first = store.checkout(
    'demo-customer',
    address,
    'demo-approved',
    'same',
    expected,
  )
  const again = createDemoStore(storage)
  const second = again.checkout(
    'demo-customer',
    address,
    'demo-approved',
    'same',
    expected,
  )
  assert.equal(second.id, first.id)
  assert.equal(again.getSnapshot().orders.length, 1)
  assert.equal(
    again.getSnapshot().products.find((p) => p.id === 'demo-1').stock,
    23,
  )
})
test('temporary addresses do not overwrite profiles; explicit save does', () => {
  const { store } = setup()
  const original = structuredClone(store.customer('demo-customer').address)
  const address = { ...original, street: '456 Different Example Road' }
  store.changeCart('add', 'demo-1', 1)
  const order = purchase(store, 'temporary', 'demo-approved', address)
  assert.equal(order.address.street, address.street)
  assert.deepEqual(store.customer('demo-customer').address, original)
  store.changeCart('add', 'demo-1', 1)
  purchase(store, 'save', 'demo-approved', address, true)
  assert.equal(store.customer('demo-customer').address.street, address.street)
})
test('stock reduction after cart creation blocks checkout and allows quantity reduction', () => {
  const { store } = setup()
  store.changeCart('add', 'demo-1', 3)
  store.setStock('demo-1', 1)
  assert.throws(
    () => purchase(store),
    /Insufficient inventory.*1 available, 3 requested/,
  )
  assert.equal(store.getSnapshot().orders.length, 0)
  store.changeCart('update', 'demo-1', 2)
  store.changeCart('update', 'demo-1', 1)
  assert.equal(purchase(store).lines[0].quantity, 1)
})
test('empty carts, negative stock, fractions and sold-out additions are rejected', () => {
  const { store } = setup()
  assert.throws(() => purchase(store), /empty/)
  for (const value of [-1, 1.5, NaN, Infinity])
    assert.throws(() => store.setStock('demo-1', value))
  assert.throws(() => store.changeCart('add', 'demo-4', 1))
  assert.throws(() => store.changeCart('add', 'demo-1', 0))
  assert.throws(() => store.changeCart('add', 'demo-1', 25))
})
test('stale cart or price quote is rejected without recording an order', () => {
  const { store } = setup()
  store.changeCart('add', 'demo-1', 1)
  const expected = quote(store)
  store.saveProduct({ ...store.getSnapshot().products[0], priceCents: 389 })
  assert.throws(
    () =>
      store.checkout(
        'demo-customer',
        store.customer('demo-customer').address,
        'demo-approved',
        'stale',
        expected,
      ),
    /prices changed/,
  )
  assert.equal(store.getSnapshot().orders.length, 0)
})
test('history keeps immutable prices; reorder uses current price and limits to remaining stock', () => {
  const { store } = setup()
  store.changeCart('add', 'demo-1', 3)
  const order = purchase(store)
  const product = store.getSnapshot().products.find((p) => p.id === 'demo-1')
  store.saveProduct({ ...product, priceCents: 375 })
  store.setStock('demo-1', 2)
  const message = store.reorder(order.id)
  assert.match(message, /only 2 of 3/)
  assert.deepEqual(store.getSnapshot().cart, [
    { itemId: 'demo-1', quantity: 2 },
  ])
  assert.equal(order.lines[0].priceCents, 399)
  assert.equal(quote(store)[0].priceCents, 375)
})
test('product addition and editing are shared and persist through reload', () => {
  const { store, storage } = setup()
  const product = {
    ...store.getSnapshot().products[0],
    id: 'demo-new',
    name: 'New test drink',
    priceCents: 299,
    originalPriceCents: 399,
    stock: 4,
    sugarG: 0.5,
  }
  store.saveProduct(product)
  store.setStock('demo-new', 2)
  const reloaded = createDemoStore(storage)
  assert.equal(reloaded.getSnapshot().products.length, 21)
  assert.equal(
    reloaded.getSnapshot().products.find((p) => p.id === 'demo-new').stock,
    2,
  )
})
test('registration saves only public profile fields and never promotes customers to administrators', () => {
  const { store, saved } = setup()
  const customer = store.register({
    ...store.customer('demo-customer'),
    username: 'new_customer',
    email: 'new@example.test',
    password: 'synthetic-do-not-persist',
    confirmPassword: 'synthetic-do-not-persist',
    role: 'admin',
  })
  assert.equal(customer.role, 'customer')
  assert.equal('password' in customer, false)
  assert.ok(!saved.get(DEMO_STORAGE_KEY).includes('synthetic-do-not-persist'))
  assert.throws(
    () => store.register({ ...customer, username: 'NEW_CUSTOMER' }),
    /already registered/,
  )
  store.saveCustomer({ ...customer, role: 'admin' }, 'personal')
  assert.equal(store.customer(customer.id).role, 'customer')
})
test('profile edits flow into future checkout without changing historical address snapshots', () => {
  const { store } = setup()
  store.changeCart('add', 'demo-1', 1)
  const old = purchase(store, 'first')
  const customer = store.customer('demo-customer')
  store.saveCustomer(
    { ...customer, address: { ...customer.address, city: 'Ottawa' } },
    'address',
  )
  store.changeCart('add', 'demo-1', 1)
  assert.equal(purchase(store, 'second').address.city, 'Ottawa')
  assert.equal(old.address.city, 'Toronto')
})
test('registration and Canadian address validation identify invalid fields', () => {
  const { store } = setup()
  const c = store.customer('demo-customer')
  const form = {
    ...c,
    password: 'x'.repeat(16),
    confirmPassword: 'x'.repeat(16),
  }
  assert.deepEqual(validateRegistration(form), {})
  const errors = validateRegistration({
    ...form,
    email: 'bad',
    password: 'short',
    confirmPassword: 'different',
    address: { ...c.address, postalCode: '12345' },
  })
  for (const field of ['email', 'password', 'confirmPassword', 'postalCode'])
    assert.ok(errors[field])
  assert.ok(validateAddress({ ...c.address, province: '' }).province)
})
test('sales filters compose across customer, product, exact date, range and status', () => {
  const { store } = setup()
  store.changeCart('add', 'demo-1', 1)
  const order = purchase(store)
  const day = orderDay(order.createdAt)
  const matching = {
    ...emptySalesFilters,
    customer: 'ALEX',
    product: 'mango',
    date: day,
    from: day,
    to: day,
    status: 'Processing',
  }
  assert.equal(filterOrders([order], matching).length, 1)
  assert.equal(
    filterOrders([order], { ...matching, status: 'Delivered' }).length,
    0,
  )
  assert.equal(
    filterOrders([order], { ...matching, product: 'nonexistent' }).length,
    0,
  )
})
test('invalid images and discounts are rejected while safe numeric nutrition is accepted', () => {
  const { store } = setup()
  const product = store.getSnapshot().products[0]
  assert.throws(() =>
    validateProduct({ ...product, image: 'javascript:alert(1)' }),
  )
  assert.throws(() =>
    validateProduct({ ...product, originalPriceCents: product.priceCents }),
  )
  assert.throws(() => validateProduct({ ...product, stock: -1 }))
  assert.doesNotThrow(() => validateProduct({ ...product, sugarG: 1.5 }))
})
test('corrupt storage recovers with a warning; blocked storage keeps a working in-memory demo', () => {
  const corrupt = createDemoStore({
    getItem: () => '{broken',
    setItem: () => {},
  })
  assert.equal(corrupt.getSnapshot().products.length, 20)
  assert.match(corrupt.getWarning(), /could not be read/)
  const memory = createDemoStore({
    getItem: () => null,
    setItem: () => {
      throw new Error('blocked')
    },
  })
  memory.changeCart('add', 'demo-1', 1)
  assert.equal(memory.getSnapshot().cart[0].quantity, 1)
  assert.match(memory.getWarning(), /only for this visit/)
})

test('a stale legacy cart cannot resurrect purchased items after the authoritative transaction was saved', () => {
  const { store, storage, saved } = setup()
  store.changeCart('add', 'demo-1', 2)
  const legacy = saved.get(DEMO_CART_KEY)
  const order = purchase(store)
  saved.set(DEMO_CART_KEY, legacy)
  const reloaded = createDemoStore(storage)
  assert.deepEqual(reloaded.getSnapshot().cart, [])
  assert.equal(reloaded.getSnapshot().orders[0].id, order.id)
})

test('registration matches the server password limits and checks confirmation', () => {
  const { store } = setup()
  const customer = store.customer('demo-customer')
  const validate = (password, confirmPassword = password) =>
    validateRegistration({ ...customer, password, confirmPassword })
  for (const length of [15, 16, 128])
    assert.deepEqual(validate('x'.repeat(length)), {})
  for (const password of ['', ' '.repeat(15), 'x'.repeat(14), 'x'.repeat(129)])
    assert.ok(validate(password).password)
  assert.equal(
    validate('x'.repeat(15), 'y'.repeat(15)).confirmPassword,
    'Passwords do not match.',
  )
})
