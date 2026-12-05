import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { AuthProvider } from '../contexts/AuthContext'
import { generateMockJwt } from '../mocks/jwtUtils'
import { mockUsers } from '../mocks/handlers/auth'
import { TOKEN_KEY, USER_KEY } from '../services/tokenStorage'
import { LoginPage } from './LoginPage'

function renderLoginPage() {
  return render(
    <AuthProvider>
      <LoginPage />
    </AuthProvider>,
  )
}

describe('LoginPage', () => {
  beforeEach(() => {
    localStorage.clear()
    window.history.pushState({}, '', '/login')
  })

  it('exibe campos identificados, obrigatórios e senha oculta', () => {
    renderLoginPage()
    expect(screen.getByRole('heading', { name: 'Bem-vindo de volta!' })).toBeVisible()
    expect(screen.getByLabelText('E-mail corporativo:')).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText('E-mail corporativo:')).toBeRequired()
    expect(screen.getByLabelText('Senha:')).toHaveAttribute('type', 'password')
    expect(screen.getByLabelText('Senha:')).toBeRequired()
  })

  it('exibe erros de validação ao enviar com campos vazios sem chamar API', async () => {
    const user = userEvent.setup()
    renderLoginPage()

    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(screen.getByText('Informe seu e-mail.')).toBeVisible()
    expect(screen.getByLabelText('E-mail corporativo:')).toHaveFocus()
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull()
  })

  it('exibe erro de validação com formato de e-mail inválido', async () => {
    const user = userEvent.setup()
    renderLoginPage()

    await user.type(screen.getByLabelText('E-mail corporativo:'), 'invalido')
    await user.type(screen.getByLabelText('Senha:'), '123456')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(screen.getByText('Informe um e-mail válido.')).toBeVisible()
  })

  it('exibe alerta de erro quando as credenciais são incorretas', async () => {
    const user = userEvent.setup()
    renderLoginPage()

    await user.type(screen.getByLabelText('E-mail corporativo:'), 'analista@portal.dev')
    await user.type(screen.getByLabelText('Senha:'), 'SenhaErrada@999')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('E-mail ou senha inválidos.')
    })
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull()
  })

  it('CA1: login válido grava o token, guarda o perfil e redireciona', async () => {
    const user = userEvent.setup()
    renderLoginPage()

    await user.type(screen.getByLabelText('E-mail corporativo:'), 'analista@portal.dev')
    await user.type(screen.getByLabelText('Senha:'), 'Analista@123')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    await waitFor(() => {
      expect(localStorage.getItem(TOKEN_KEY)).toBeTruthy()
      expect(localStorage.getItem(USER_KEY)).toContain('analista@portal.dev')
      expect(window.location.pathname).toBe('/home')
    })
  })

  it('foca a senha do formulário quando apenas ela está vazia', async () => {
    const user = userEvent.setup()
    renderLoginPage()
    await user.type(screen.getByLabelText('E-mail corporativo:'), 'analista@portal.dev')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(screen.getByLabelText('Senha:')).toHaveFocus()
  })

  it.each(['/campanhas?status=active#lista', '/\\evil.test'])('aplica destino seguro após autenticar: %s', async target => {
    window.history.replaceState({}, '', `/login?from=${encodeURIComponent(target)}`)
    const user = userEvent.setup()
    renderLoginPage()
    await user.type(screen.getByLabelText('E-mail corporativo:'), 'analista@portal.dev')
    await user.type(screen.getByLabelText('Senha:'), 'Analista@123')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))
    await waitFor(() => expect(window.location.pathname + window.location.search + window.location.hash).toBe(target.startsWith('/\\') ? '/home' : target))
  })

  it.each(['/relatorios?period=30d#indicadores', '/\\evil.test'])('valida o retorno também para sessão já autenticada: %s', async target => {
    const user = mockUsers['analista@portal.dev'].user
    localStorage.setItem(TOKEN_KEY, generateMockJwt(user, 3600))
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    window.history.replaceState({}, '', `/login?from=${encodeURIComponent(target)}`)
    renderLoginPage()
    await waitFor(() => expect(window.location.pathname + window.location.search + window.location.hash).toBe(target.startsWith('/\\') ? '/home' : target))
  })
})
