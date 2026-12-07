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
  getStoredUser,
  isSessionActive,
  remainingSessionMs,
  saveSession,
} from '../services/tokenStorage'
import { replaceRoute } from '../navigation/replaceRoute'

export interface AuthContextValue {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (credentials: LoginCredentials) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)

function sanitizeRedirectPath(path: string | null): string {
  if (!path) return '/home'
  // Garante que é um caminho interno seguro (começa com / e não com // ou protocolo)
  if (path.startsWith('/') && !path.startsWith('//') && !path.includes(':')) {
    return path
  }
  return '/home'
}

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
    replaceRoute('/login')
  }, [feedback])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession()
      setUser(null)
      const current = window.location.pathname + window.location.search
      const fromParam = encodeURIComponent(current)
      replaceRoute(`/login?from=${fromParam}`)
    })

    return () => {
      setUnauthorizedHandler(null)
    }
  }, [])

  useEffect(() => {
    if (!user) return
    const remaining = remainingSessionMs()
    if (remaining === null) {
      endSession(true)
      return
    }
    if (remaining <= 0) {
      endSession(true)
      return
    }
    const timer = window.setTimeout(() => {
      void logoutRequest()
      endSession(true)
    }, remaining)
    return () => window.clearTimeout(timer)
  }, [user, endSession])

  const login = useCallback(async (credentials: LoginCredentials) => {
    setIsLoading(true)
    try {
      const response = await loginRequest(credentials)
      saveSession(response.user, response.expiresIn)
      setUser(response.user)

      const searchParams = new URLSearchParams(window.location.search)
      const from = sanitizeRedirectPath(searchParams.get('from'))
      replaceRoute(from)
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
