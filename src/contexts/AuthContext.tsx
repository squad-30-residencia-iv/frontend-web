import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { setUnauthorizedHandler } from '../services/api'
import { loginRequest } from '../services/auth'
import type { AuthUser, LoginCredentials } from '../services/auth.types'
import {
  clearSession,
  decodeJwtPayload,
  getStoredUser,
  getValidToken,
  saveSession,
  TOKEN_KEY,
  USER_KEY,
} from '../services/tokenStorage'
import { replaceRoute } from '../navigation/replaceRoute'
import { safeInternalPath } from '../navigation/safeRedirect'

export interface AuthContextValue {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (credentials: LoginCredentials) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const validToken = getValidToken()
    if (!validToken) {
      clearSession()
      return null
    }
    return getStoredUser()
  })

  const [isLoading, setIsLoading] = useState(false)

  const expireSession = useCallback(() => {
    clearSession()
    setUser(null)
    if (window.location.pathname !== '/login') {
      const current = safeInternalPath(
        window.location.pathname + window.location.search + window.location.hash,
      )
      replaceRoute(`/login?from=${encodeURIComponent(current)}`)
    }
  }, [])

  // Revalida inclusive após suspensão da aba e mudanças em outra janela.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const revalidate = () => {
      clearTimeout(timer)
      const token = getValidToken()
      const storedUser = token ? getStoredUser() : null
      if (!token || !storedUser) {
        if (user) expireSession()
        return
      }
      setUser(current => JSON.stringify(current) === JSON.stringify(storedUser) ? current : storedUser)
      const payload = decodeJwtPayload(token)
      if (payload) {
        timer = setTimeout(revalidate, Math.min(payload.exp * 1000 - Date.now(), 2_147_483_647))
      }
    }
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea === localStorage &&
        (event.key === null || event.key === TOKEN_KEY || event.key === USER_KEY)) revalidate()
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible') revalidate()
    }
    revalidate()
    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', revalidate)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', revalidate)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [user, expireSession])

  useEffect(() => {
    setUnauthorizedHandler(expireSession)
    return () => {
      setUnauthorizedHandler(null)
    }
  }, [expireSession])

  const login = useCallback(async (credentials: LoginCredentials) => {
    const target = safeInternalPath(new URLSearchParams(window.location.search).get('from'))
    setIsLoading(true)
    try {
      const response = await loginRequest(credentials)
      saveSession(response.token, response.user)
      setUser(response.user)

      replaceRoute(target)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const logout = useCallback(async () => {
    clearSession()
    setUser(null)
    replaceRoute('/login')
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user && getValidToken()),
      isLoading,
      login,
      logout,
    }),
    [user, isLoading, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

const defaultAuthFallback: AuthContextValue = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  login: async () => {},
  logout: async () => {},
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  return context ?? defaultAuthFallback
}
