import { mockUsers } from '../mocks/handlers/auth'
import { generateMockJwt } from '../mocks/jwtUtils'
import { TOKEN_KEY, USER_KEY } from '../services/tokenStorage'

export type TestAccount = 'analista@portal.dev' | 'gestor@portal.dev' | 'admin@portal.dev'

/**
 * Grava uma sessão válida, como a do login, para a conta de demonstração. Com o AuthProvider por cima, a
 * ProtectedRoute mostra a página (US-039, F-08).
 */
export function signInForTest(email: TestAccount = 'analista@portal.dev') {
  const account = mockUsers[email].user
  localStorage.setItem(TOKEN_KEY, generateMockJwt(account, 3600))
  localStorage.setItem(USER_KEY, JSON.stringify(account))
  return account
}
