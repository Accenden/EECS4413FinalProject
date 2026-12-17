import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { currentUser, loginAccount, logoutAccount, registerAccount, ApiRequestError } from '../api'
import { loadCustomer, registrationProfile } from '../services/profiles'
import type { Customer, Registration } from '../phase2Types'

interface AuthValue {
  user: Customer | null
  profile: Customer | null
  setProfile: (profile: Customer) => void
  loading: boolean
  login: (username: string, password: string) => Promise<void>
  register: (form: Registration) => Promise<void>
  logout: () => Promise<void>
}
const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Customer | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    currentUser().then(account => loadCustomer(account))
      .then(customer => { if (active) setProfile(customer) })
      .catch(e => {
        if (active && !(e instanceof ApiRequestError && e.status === 401)) setError(e.message)
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function login(username: string, password: string) {
    setError('')
    await loginAccount(username, password)
    setProfile(null)
    setProfile(await loadCustomer(await currentUser()))
  }
  async function register(form: Registration) {
    await registerAccount(form.username, form.password, registrationProfile(form))
    await login(form.username, form.password)
  }
  async function logout() {
    await logoutAccount()
    setProfile(null)
  }
  return (
    <AuthContext.Provider value={{ user: profile, profile, setProfile, loading, login, register, logout }}>
      {error && <p role="alert" className="error">{error}</p>}
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('AuthProvider is required')
  return context
}
