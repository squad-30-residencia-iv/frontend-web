import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useFeedback } from '../components/ui/useFeedback'
import { setUnauthorizedHandler } from '../services/api'
import { loginRequest, logoutRequest } from '../services/auth'
import type { AuthUser, LoginCredentials } from '../services/auth.types'
import {
  clearSession,
  EXPIRES_AT_KEY,
  getStoredUser,
  isSessionActive,
  remainingSessionMs,
  saveSession,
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
  const feedback = useFeedback()
  const [user, setUser] = useState<AuthUser | null>(() => {
    if (!isSessionActive()) {
      clearSession()
      return null
    }
    return getStoredUser()
  })

  const [isLoading, setIsLoading] = useState(false)

  const endSession = useCallback((expired: boolean) => {
    clearSession()
    setUser(null)
    if (expired) {
      feedback.warning({ title: 'Sessão expirada', description: 'Entre novamente para continuar.' })
    }
    if (window.location.pathname !== '/login') {
      const current = safeInternalPath(
        window.location.pathname + window.location.search + window.location.hash,
      )
      replaceRoute(`/login?from=${encodeURIComponent(current)}`)
    }
  }, [feedback])

  useEffect(() => {
    setUnauthorizedHandler(() => endSession(false))
    return () => {
      setUnauthorizedHandler(null)
    }
  }, [endSession])

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const revalidate = (announceExpiry: boolean) => {
      clearTimeout(timer)
      if (!isSessionActive()) {
        if (user) endSession(announceExpiry)
        return
      }
      const storedUser = getStoredUser()
      if (!storedUser) {
        if (user) endSession(announceExpiry)
        return
      }
      setUser(current => JSON.stringify(current) === JSON.stringify(storedUser) ? current : storedUser)
      const remaining = remainingSessionMs() ?? 0
      const maxDelay = 2_147_483_647
      if (remaining > maxDelay) {
        timer = setTimeout(() => revalidate(false), maxDelay)
        return
      }
      timer = setTimeout(() => {
        void logoutRequest()
        endSession(true)
      }, Math.max(remaining, 0))
    }
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea === localStorage &&
        (event.key === null || event.key === USER_KEY || event.key === EXPIRES_AT_KEY)) {
        revalidate(false)
      }
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible') revalidate(true)
    }
    const onFocus = () => revalidate(true)
    revalidate(true)
    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [user, endSession])

  const login = useCallback(async (credentials: LoginCredentials) => {
    const target = safeInternalPath(new URLSearchParams(window.location.search).get('from'))
    setIsLoading(true)
    try {
      const response = await loginRequest(credentials)
      saveSession(response.user, response.expiresIn)
      setUser(response.user)

      replaceRoute(target)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const logout = useCallback(async () => {
    await logoutRequest()
    clearSession()
    setUser(null)
    replaceRoute('/login')
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user && isSessionActive()),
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
