import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { addToCart, getCart, removeCartItem, updateCartItem, type Cart } from '../api'
import { placeOrder } from '../services/orders'
import type { Product } from '../types'
import { toCents } from '../utils/money'

interface CartContextValue {
  lines: Cart['items']
  count: number
  subtotalCents: number
  busy: boolean
  ready: boolean
  error: string
  notice: string
  quantity: (id: string) => number
  add: (id: string, quantity?: number) => Promise<boolean>
  update: (id: string, quantity: number) => Promise<boolean>
  remove: (id: string) => Promise<boolean>
  checkout: typeof placeOrder
}
const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ products, refresh, children }: {
  products: Product[]
  refresh: () => Promise<void>
  children: ReactNode
}) {
  const [cart, setCart] = useState<Cart | null>(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  // Each write replaces the browser cookie, so a second write must wait.
  const locked = useRef(true)
  useEffect(() => {
    let active = true
    locked.current = true
    setBusy(true)
    getCart().then(result => {
      if (active) {
        setCart(result)
        locked.current = false
      }
    }).catch(e => {
      if (active) {
        setCart(null)
        setError(`Could not load cart. ${e.message}`)
      }
    }).finally(() => { if (active) setBusy(false) })
    return () => { active = false }
  }, [products])

  async function change(action: 'add' | 'update' | 'remove', id: string, amount = 1) {
    if (locked.current) return false
    locked.current = true
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const updated = action === 'add' ? await addToCart(id, amount)
        : action === 'update' ? await updateCartItem(id, amount)
        : await removeCartItem(id)
      setCart(updated)
      const name = products.find(p => p.id === id)?.name ?? 'Item'
      setNotice(action === 'add' ? `${amount} × ${name} added to cart.`
        : action === 'remove' ? 'Item removed from cart.' : 'Cart quantity updated.')
      return true
    } catch (e) {
      setError((e as Error).message)
      return false
    } finally {
      locked.current = false
      setBusy(false)
    }
  }

  const checkout: typeof placeOrder = async (...args) => {
    if (locked.current) throw new Error('Wait for the cart update to finish.')
    locked.current = true
    setBusy(true)
    setNotice('')
    setError('')
    try {
      const receipt = await placeOrder(...args)
      setCart({ items: [], itemCount: 0, subtotal: 0 })
      await refresh()
      return receipt
    } finally {
      locked.current = false
      setBusy(false)
    }
  }

  return (
    <CartContext.Provider value={{
      lines: cart?.items ?? [], count: cart?.itemCount ?? 0, subtotalCents: toCents(cart?.subtotal ?? 0),
      ready: cart !== null, busy, error, notice,
      quantity: id => cart?.items.find(l => l.itemId === id)?.quantity ?? 0,
      add: (id, amount = 1) => change('add', id, amount),
      update: (id, amount) => change('update', id, amount),
      remove: id => change('remove', id), checkout,
    }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart(): CartContextValue {
  const cart = useContext(CartContext)
  if (!cart) throw new Error('CartProvider is required')
  return cart
}
