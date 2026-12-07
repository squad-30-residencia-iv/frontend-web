import { useContext, useEffect, type ReactNode } from 'react'
import { AuthContext } from '../../contexts/AuthContext'
import { replaceRoute } from '../../navigation/replaceRoute'
import type { UserRole } from '../../services/auth.types'
import './ProtectedRoute.css'

export interface ProtectedRouteProps {
  children: ReactNode
  allowedRoles?: readonly UserRole[]
}

/**
 * Página que exige sessão (US-039, F-08). Fechada por padrão: sem AuthProvider não há como saber quem é o usuário,
 * então nada é mostrado. Os hooks ficam todos no topo, antes de qualquer retorno.
 */
export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const auth = useContext(AuthContext)
  const hasProvider = auth !== undefined
  const isLoading = auth?.isLoading ?? false
  const isAuthenticated = auth?.isAuthenticated ?? false
  const user = auth?.user ?? null

  useEffect(() => {
    if (hasProvider && !isLoading && !isAuthenticated) {
      const current = window.location.pathname + window.location.search
      replaceRoute(`/login?from=${encodeURIComponent(current)}`)
    }
  }, [hasProvider, isLoading, isAuthenticated])

  if (!hasProvider || isLoading || !isAuthenticated || !user) {
    return null
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <main className="protected-route-message">
        <h2>Acesso não autorizado</h2>
        <p>Seu perfil não possui permissão para acessar esta área.</p>
      </main>
    )
  }

  return <>{children}</>
}
