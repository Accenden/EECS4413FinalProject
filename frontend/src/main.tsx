import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Catalog, newCatalogueView, type CatalogueView } from './Catalog'
import { BrandsPage } from './pages/BrandsPage'
import { catalogueBrands } from './utils/brands'
import { CartView } from './CartView'
import { ItemView } from './ItemView'
import { Navbar, Footer } from './components/Layout'
import { CartProvider, useCart } from './context/CartContext'
import { loadProducts } from './services/products'
import type { Product } from './types'
import { AuthProvider } from './context/AuthContext'
import { AuthPage } from './pages/AuthPage'
import { AccountPage } from './pages/AccountPage'
import { CheckoutPage } from './pages/CheckoutPage'
import { AdminPage } from './pages/AdminPage'
import { OrderPage } from './pages/Orders'
import { DemoNotice } from './components/FormFields'
import './styles.css'

function useRoute() {
  const read = () => window.location.hash.slice(1) || '/shop'
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const change = () => setRoute(read())
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  return route
}
function Storefront({
  products,
  refresh,
  route,
}: {
  products: Product[]
  refresh: () => Promise<void>
  route: string
}) {
  const cart = useCart()
  const path = route.split('?')[0]
  const query = route.split('?')[1] ?? ''
  const [catalogueViews, setCatalogueViews] = useState<
    Record<string, CatalogueView>
  >({})
  const lastCatalogueRoute = useRef('/shop')
  const selectedBrand = path.startsWith('/brands/')
    ? catalogueBrands(products).find((entry) => entry.slug === path.slice(8))
        ?.brand
    : undefined
  useEffect(() => {
    if (path === '/shop' || path.startsWith('/brands/'))
      lastCatalogueRoute.current = path
  }, [path])
  const main = useRef<HTMLElement>(null)
  useEffect(() => {
    const title = path.startsWith('/products/')
      ? (products.find((p) => p.id === path.slice(10))?.name ?? 'Product')
      : path.startsWith('/brands/')
        ? (selectedBrand ?? 'Brands')
        : path.startsWith('/admin')
          ? 'Administration'
          : path.startsWith('/account')
            ? 'My account'
            : path.startsWith('/confirmation/')
              ? 'Order confirmation'
              : ({
                  '/shop': 'Shop',
                  '/brands': 'Brands',
                  '/cart': 'Cart',
                  '/login': 'Sign in',
                  '/register': 'Create account',
                  '/checkout': 'Checkout',
                }[path] ?? 'Page not found')
    document.title = `${title} | Canopy`
  }, [path, products])
  useEffect(() => {
    main.current?.focus()
    window.scrollTo(0, 0)
  }, [route])

  return (
    <>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault()
          main.current?.focus()
        }}
      >
        Skip to content
      </a>
      <Navbar route={path} />
      <div className="feedback" aria-live="polite" aria-atomic="true">
        {cart.notice && (
          <span>
            {cart.notice} <a href="#/cart">View cart →</a>
          </span>
        )}
      </div>
      {cart.error && (
        <p className="cart-error error" role="alert">
          {cart.error}
        </p>
      )}
      <main id="main-content" tabIndex={-1} ref={main}>
        {path === '/brands' ? (
          <BrandsPage products={products} />
        ) : path === '/shop' || path.startsWith('/brands/') ? (
          path !== '/shop' && !selectedBrand ? (
            <>
              <h1>Brand not found</h1>
              <a href="#/brands">Back to all brands</a>
            </>
          ) : (
            <Catalog
              key={path}
              products={products}
              brand={selectedBrand}
              view={catalogueViews[path] ?? newCatalogueView(selectedBrand)}
              onChange={(view) =>
                setCatalogueViews((previous) => ({ ...previous, [path]: view }))
              }
            />
          )
        ) : route.startsWith('/products/') ? (
          <ItemView
            key={route}
            id={route.slice(10)}
            backTo={lastCatalogueRoute.current}
            products={products}
          />
        ) : route === '/cart' ? (
          <CartView products={products} />
        ) : path === '/checkout' ? (
          <CheckoutPage products={products} />
        ) : path === '/login' || path === '/register' ? (
          <AuthPage key={route} register={path === '/register'} query={query} />
        ) : path === '/account' || path.startsWith('/account/') ? (
          <AccountPage path={path} />
        ) : path === '/admin' || path.startsWith('/admin/') ? (
          <AdminPage path={path} refresh={refresh} />
        ) : path.startsWith('/confirmation/') ? (
          <>
            <DemoNotice />
            {query === 'address=unsaved' && <p role="alert">Your order succeeded, but the new address could not be saved.</p>}
            <OrderPage id={path.slice(14)} confirmation />
          </>
        ) : (
          <section className="empty-state">
            <h1>Page not found</h1>
            <a href="#/shop">Return to shop</a>
          </section>
        )}
      </main>
      <Footer />
    </>
  )
}
function App() {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [error, setError] = useState('')
  const route = useRoute()
  async function refresh() {
    setError('')
    try {
      setProducts(await loadProducts())
    } catch (e) {
      setError((e as Error).message)
    }
  }
  useEffect(() => { void refresh() }, [])
  return (
    <>
      {error && (
        <div role="alert" className="error">
          Could not load the catalogue. {error}{' '}
          <button onClick={() => void refresh()}>Retry</button>
        </div>
      )}
      {products ? (
        <CartProvider products={products} refresh={refresh}>
          <Storefront products={products} refresh={refresh} route={route} />
        </CartProvider>
      ) : !error && <main><p role="status">Loading catalogue...</p></main>}
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  <AuthProvider>
    <App />
  </AuthProvider>,
)
