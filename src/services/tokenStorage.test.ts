import { beforeEach, describe, expect, it } from 'vitest'
import { mockUsers } from '../mocks/handlers/auth'
import {
  clearSession,
  EXPIRES_AT_KEY,
  getExpiresAt,
  getStoredUser,
  isSessionActive,
  saveSession,
  USER_KEY,
} from './tokenStorage'

const testUser = mockUsers['analista@portal.dev'].user

describe('tokenStorage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('salva perfil e expiração sem JWT', () => {
    saveSession(testUser, 3600)

    expect(getStoredUser()).toEqual(testUser)
    expect(getExpiresAt()).toBeGreaterThan(Date.now())
    expect(localStorage.getItem(USER_KEY)).toContain(testUser.email)
    expect(localStorage.getItem('portal:auth:token')).toBeNull()
    expect(isSessionActive()).toBe(true)
  })

  it('limpa sessão inclusive JWT antigo', () => {
    localStorage.setItem('portal:auth:token', 'legado')
    saveSession(testUser, 3600)
    clearSession()

    expect(getStoredUser()).toBeNull()
    expect(getExpiresAt()).toBeNull()
    expect(localStorage.getItem(USER_KEY)).toBeNull()
    expect(localStorage.getItem(EXPIRES_AT_KEY)).toBeNull()
    expect(localStorage.getItem('portal:auth:token')).toBeNull()
  })

  it('sessão expirada não autenticada', () => {
    saveSession(testUser, -10)
    expect(isSessionActive()).toBe(false)
  })

  it('JWT legado sem expiresAt não conta como sessão', () => {
    localStorage.setItem('portal:auth:token', 'eyJhbGciOiJub25lIn0.e30.x')
    localStorage.setItem(USER_KEY, JSON.stringify(testUser))
    expect(isSessionActive()).toBe(false)
  })
})
