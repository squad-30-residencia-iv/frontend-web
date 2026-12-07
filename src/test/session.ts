import { mockUsers } from '../mocks/handlers/auth'
import { saveSession } from '../services/tokenStorage'

export type TestAccount = 'analista@portal.dev' | 'gestor@portal.dev' | 'admin@portal.dev'

/**
 * Grava uma sessão válida, como a do login, para a conta de demonstração. Com o AuthProvider por cima, a
 * ProtectedRoute mostra a página (US-039, F-08).
 */
export function signInForTest(email: TestAccount = 'analista@portal.dev', expiresInSeconds = 3600) {
  const account = mockUsers[email].user
  saveSession(account, expiresInSeconds)
  return account
}
