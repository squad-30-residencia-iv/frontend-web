import { describe, expect, it } from 'vitest'
import { mockUsers } from '../mocks/handlers/auth'
import { InvalidCredentialsError, loginRequest } from './auth'
import { isLoginResponse } from './auth.types'

const analyst = mockUsers['analista@portal.dev'].user

describe('auth service', () => {
  it('recusa resposta de login sem profile.name', () => {
    const profile = { userId: analyst.id, email: analyst.email, role: analyst.role, networkId: analyst.networkId }
    const response = { token: 'mock-token', expiresIn: 3600, message: 'OK', profile }
    expect(isLoginResponse(response)).toBe(false)
    expect(isLoginResponse({ ...response, profile: { ...profile, name: analyst.name } })).toBe(true)
  })
  it('loginRequest traduz profile para a sessão sem JWT', async () => {
    const data = await loginRequest({
      email: 'analista@portal.dev',
      password: 'Analista@123',
    })

    expect(data).not.toHaveProperty('token')
    expect(data.expiresIn).toBe(3600)
    expect(data.user).toEqual({
      id: analyst.id,
      name: analyst.name,
      email: analyst.email,
      role: 'analista',
      networkId: analyst.networkId,
    })
  })

  it('loginRequest com credenciais inválidas lança InvalidCredentialsError', async () => {
    await expect(
      loginRequest({
        email: 'analista@portal.dev',
        password: 'senha-errada',
      }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError)
  })
})
