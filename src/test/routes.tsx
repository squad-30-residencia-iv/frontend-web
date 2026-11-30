import { resolveRoute, usePathname } from '../App'

/**
 * As rotas do App sem a ProtectedRoute, para os testes das páginas no modo de demonstração (sem AuthProvider, com os
 * dados locais), que é o que esses testes cobrem. No portal toda página passa pela guarda, que é fechada sem sessão
 * (US-039, F-08) e tem testes próprios em App.test.tsx e ProtectedRoute.test.tsx.
 */
export function AppWithoutSessionGuard() {
  return resolveRoute(usePathname()).element
}
