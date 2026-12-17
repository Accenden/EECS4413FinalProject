import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { SignOutButton } from '../pages/AccountPage'
export function Navbar({ route }: { route: string }) {
  const { count } = useCart()
  const { user } = useAuth()
  return (
    <header className="site-header">
      <div className="header-inner">
        <a href="#/shop" className="logo" aria-label="Canopy home">
          Canopy
        </a>
        <nav aria-label="Main navigation">
          <a
            href="#/shop"
            aria-current={route === '/shop' ? 'page' : undefined}
          >
            Shop
          </a>
          <a
            href="#/brands"
            aria-current={route.startsWith('/brands') ? 'page' : undefined}
          >
            Brands
          </a>
          {user?.role === 'admin' && (
            <a
              href="#/admin"
              aria-current={route.startsWith('/admin') ? 'page' : undefined}
            >
              Admin
            </a>
          )}
        </nav>
        <div className="header-actions">
          <a
            href="#/account"
            aria-current={route === '/account' ? 'page' : undefined}
          >
            {user ? 'My account' : 'Account'}
          </a>
          {user && <SignOutButton />}
          <a
            className="cart-link"
            href="#/cart"
            aria-current={route === '/cart' ? 'page' : undefined}
            aria-label={`Shopping cart, ${count} items`}
          >
            <svg
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
            >
              <path
                d="M3 3h2l3 12h11l2-9H6M9 19h.01M18 19h.01"
                strokeLinecap="round"
              />
              <circle cx="9" cy="19" r="1" />
              <circle cx="18" cy="19" r="1" />
            </svg>
            <span>Cart</span>
            <span className="cart-count">{count}</span>
          </a>
        </div>
      </div>
    </header>
  )
}
export function Footer() {
  return (
    <footer className="site-footer">
      <div>
        <a className="footer-brand" href="#/shop">
          Canopy
        </a>
      </div>
      <nav aria-label="Footer navigation">
        <a href="#/shop">Shop all</a>
        <a href="#/cart">Your cart</a>
      </nav>
      <p className="footer-note">Prices in CAD</p>
    </footer>
  )
}
