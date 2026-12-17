import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { request, type BackendUser } from '../api'
import { loadInventory } from '../services/products'
import { customerFor, loadCustomer } from '../services/profiles'
import { loadOrders } from '../services/orders'
import type { Order, Customer } from '../phase2Types'
import type { Product } from '../types'

interface AdminData {
  products: Product[]
  customers: Customer[]
  orders: Order[]
}
const AdminContext = createContext<(AdminData & { reload: () => Promise<void> }) | null>(null)

export function AdminProvider({ children, refresh, section }: {
  children: ReactNode
  refresh: () => Promise<void>
  section: string
}) {
  const [data, setData] = useState<AdminData | null>(null)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    async function load() {
      const overview = section === 'overview'
      const [inventory, accounts, orders] = await Promise.all([
        overview || ['products', 'inventory'].includes(section) ? loadInventory() : [],
        overview || section === 'customers' ? request<BackendUser[]>('/api/admin/users') : [],
        ['overview', 'customers', 'sales', 'orders'].includes(section) ? loadOrders(true) : [],
      ])
      const customers = await Promise.all(accounts.map(account =>
        section === 'customers' && account.role === 'USER'
          ? loadCustomer(account, true) : customerFor(account)))
      const products = section === 'products' ? inventory : inventory.filter(item => item.active)
      if (active) setData({ products, customers, orders })
    }
    load().catch(e => { if (active) setError(e.message) })
    return () => { active = false }
  }, [section, revision])

  async function reload() {
    setError('')
    setRevision(n => n + 1)
    await refresh()
  }
  if (error) return <p role="alert">{error} <button onClick={() => void reload()}>Retry</button></p>
  if (!data) return <p role="status">Loading administration...</p>
  return <AdminContext.Provider value={{ ...data, reload }}>{children}</AdminContext.Provider>
}

export function useAdmin() {
  const data = useContext(AdminContext)
  if (!data) throw new Error('AdminProvider is required')
  return data
}
