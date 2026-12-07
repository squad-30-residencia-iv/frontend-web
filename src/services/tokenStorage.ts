import { isAuthUser, type AuthUser } from './auth.types'

export const USER_KEY = 'portal:auth:user'
export const EXPIRES_AT_KEY = 'portal:auth:expiresAt'
const LEGACY_TOKEN_KEY = 'portal:auth:token'

/** O localStorage pode lançar erro (modo privado, cota cheia). Nesses casos tratamos como "sem sessão". */
function safely<T>(action: () => T, fallback: T): T {
  try {
    return action()
  } catch {
    return fallback
  }
}

export function saveSession(user: AuthUser, expiresInSeconds: number) {
  const expiresAt = Date.now() + expiresInSeconds * 1000
  safely(() => {
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    localStorage.setItem(EXPIRES_AT_KEY, String(expiresAt))
    localStorage.removeItem(LEGACY_TOKEN_KEY)
  }, undefined)
}

export function clearSession() {
  safely(() => {
    localStorage.removeItem(USER_KEY)
    localStorage.removeItem(EXPIRES_AT_KEY)
    localStorage.removeItem(LEGACY_TOKEN_KEY)
  }, undefined)
}

export function getExpiresAt(): number | null {
  return safely(() => {
    const raw = localStorage.getItem(EXPIRES_AT_KEY)
    if (!raw) return null
    const expiresAt = Number(raw)
    return Number.isFinite(expiresAt) ? expiresAt : null
  }, null)
}

export function getStoredUser(): AuthUser | null {
  return safely(() => {
    const raw = localStorage.getItem(USER_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    return isAuthUser(parsed) ? parsed : null
  }, null)
}

export function isSessionActive(nowMs: number = Date.now()): boolean {
  const expiresAt = getExpiresAt()
  return expiresAt !== null && expiresAt > nowMs && getStoredUser() !== null
}

export function remainingSessionMs(nowMs: number = Date.now()): number | null {
  const expiresAt = getExpiresAt()
  if (expiresAt === null) return null
  return expiresAt - nowMs
}

/** Identifica a sessão para invalidar caches (catálogo) quando o usuário troca. */
export function getSessionKey(): string | null {
  const user = getStoredUser()
  const expiresAt = getExpiresAt()
  if (!user || expiresAt === null) return null
  return `${user.id}:${expiresAt}`
}
