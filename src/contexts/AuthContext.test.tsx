import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { mockUsers } from '../mocks/handlers/auth'
import { server } from '../mocks/server'
import { api } from '../services/api'
import { EXPIRES_AT_KEY, USER_KEY } from '../services/tokenStorage'
import { signInForTest } from '../test/session'
import { AuthProvider, useAuth } from './AuthContext'

const analystUser = mockUsers['analista@portal.dev'].user

function wrapper({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>
}

describe('AuthContext', () => {
  it('restaura sessão válida existente no localStorage', () => {
    signInForTest()

    const { result } = renderHook(() => useAuth(), { wrapper })

    expect(result.current.isAuthenticated).toBe(true)
    expect(result.current.user).toEqual(analystUser)
  })

  it('descarta sessão caso a expiração já tenha passado', () => {
    signInForTest('analista@portal.dev', -10)

    const { result } = renderHook(() => useAuth(), { wrapper })

    expect(result.current.isAuthenticated).toBe(false)
    expect(result.current.user).toBeNull()
    expect(localStorage.getItem(USER_KEY)).toBeNull()
    expect(localStorage.getItem(EXPIRES_AT_KEY)).toBeNull()
  })

  it('login atualiza estado e grava perfil sem JWT', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper })

    expect(result.current.isAuthenticated).toBe(false)

    await act(async () => {
      await result.current.login({
        email: 'analista@portal.dev',
        password: 'Analista@123',
      })
    })

    expect(result.current.isAuthenticated).toBe(true)
    expect(result.current.user?.email).toBe('analista@portal.dev')
    expect(localStorage.getItem('portal:auth:token')).toBeNull()
    expect(localStorage.getItem(USER_KEY)).toContain('analista@portal.dev')
  })

  it('logout chama a API e limpa sessão local', async () => {
    signInForTest()
    let logoutCalls = 0
    server.use(
      http.post('*/api/v1/auth/logout', () => {
        logoutCalls += 1
        return new HttpResponse(null, { status: 204 })
      }),
    )

    const { result } = renderHook(() => useAuth(), { wrapper })
    expect(result.current.isAuthenticated).toBe(true)

    await act(async () => {
      await result.current.logout()
    })

    expect(logoutCalls).toBe(1)
    expect(result.current.isAuthenticated).toBe(false)
    expect(result.current.user).toBeNull()
    expect(localStorage.getItem(USER_KEY)).toBeNull()
  })

  it('resposta 401 em rota privada limpa a sessão via interceptor', async () => {
    signInForTest()

    const { result } = renderHook(() => useAuth(), { wrapper })
    expect(result.current.isAuthenticated).toBe(true)

    await act(async () => {
      server.use(
        http.get('*/api/v1/system/status', () =>
          HttpResponse.json(
            { status: 401, detail: 'Autenticação necessária.', code: 'AUTH_UNAUTHENTICATED' },
            { status: 401 },
          ),
        ),
      )
      try {
        await api.get('/api/v1/system/status')
      } catch {
        // Ignora o erro da resposta
      }
    })

    expect(result.current.isAuthenticated).toBe(false)
    expect(result.current.user).toBeNull()
  })
})
