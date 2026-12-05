import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { AuthProvider } from '../../contexts/AuthContext'
import { generateMockJwt } from '../../mocks/jwtUtils'
import { mockUsers } from '../../mocks/handlers/auth'
import { TOKEN_KEY, USER_KEY } from '../../services/tokenStorage'
import { PortalLayout } from './PortalLayout'

const analyst = mockUsers['analista@portal.dev'].user
const admin = mockUsers['admin@portal.dev'].user

describe('PortalLayout', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renderizado sem autenticação, exibe identidade neutra e não mostra botão Sair', () => {
    render(
      <PortalLayout>
        <div>Conteúdo de teste</div>
      </PortalLayout>,
    )

    expect(screen.getByText('Sessão não identificada')).toBeVisible()
    expect(screen.getByText('Sem perfil')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Sair' })).not.toBeInTheDocument()
  })

  it('renderizado com sessão autenticada, exibe o nome do usuário logado e o botão Sair', () => {
    const token = generateMockJwt(analyst, 3600)
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(analyst))

    render(
      <AuthProvider>
        <PortalLayout>
          <div>Conteúdo autenticado</div>
        </PortalLayout>
      </AuthProvider>,
    )

    expect(screen.getByText('Beatriz Analista')).toBeVisible()
    expect(screen.getByText('Analista de Campanhas')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Sair' })).toBeVisible()
  })

  it('sessão de gestor mostra o rótulo Gestor', () => {
    const gestor = mockUsers['gestor@portal.dev'].user
    const token = generateMockJwt(gestor, 3600)
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(gestor))

    render(
      <AuthProvider>
        <PortalLayout>
          <div>Conteúdo autenticado</div>
        </PortalLayout>
      </AuthProvider>,
    )

    expect(screen.getByText('Bruno Costa')).toBeVisible()
    expect(screen.getByText('Gestor')).toBeVisible()
  })

  it.each([
    ['admin@portal.dev', true],
    ['analista@portal.dev', false],
    ['gestor@portal.dev', false],
  ] as const)('a sessão de %s vê Cadastros na Sidebar: %s', (email, visible) => {
    const sessionUser = mockUsers[email].user
    localStorage.setItem(TOKEN_KEY, generateMockJwt(sessionUser, 3600))
    localStorage.setItem(USER_KEY, JSON.stringify(sessionUser))

    render(
      <AuthProvider>
        <PortalLayout>
          <div>Conteúdo</div>
        </PortalLayout>
      </AuthProvider>,
    )

    const links = within(screen.getByRole('navigation', { name: 'Principal' })).getAllByRole('link').map(link => link.textContent)
    const expected = ['Visão geral', 'Campanhas', 'Vouchers', 'Relatórios', 'Auditoria']
    expect(links).toEqual(visible ? [...expected, 'Cadastros', 'Aplicações', 'Grupos'] : expected)
  })

  it('clicar em Sair encerra a sessão e remove o token', async () => {
    const user = userEvent.setup()
    const token = generateMockJwt(analyst, 3600)
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(analyst))

    render(
      <AuthProvider>
        <PortalLayout>
          <div>Conteúdo</div>
        </PortalLayout>
      </AuthProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Sair' }))

    expect(localStorage.getItem(TOKEN_KEY)).toBeNull()
    expect(localStorage.getItem(USER_KEY)).toBeNull()
  })

  it('não exibe o item "Aplicações" para visitante sem perfil', () => {
    render(
      <PortalLayout>
        <div>Conteúdo</div>
      </PortalLayout>,
    )

    expect(screen.queryByRole('link', { name: /Aplicações/i })).not.toBeInTheDocument()
  })

  it('não exibe o item "Aplicações" para usuário com perfil analista', () => {
    const token = generateMockJwt(analyst, 3600)
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(analyst))

    render(
      <AuthProvider>
        <PortalLayout>
          <div>Conteúdo</div>
        </PortalLayout>
      </AuthProvider>,
    )

    expect(screen.queryByRole('link', { name: /Aplicações/i })).not.toBeInTheDocument()
  })

  it('exibe o item "Aplicações" exclusivamente para usuário com perfil administrador', () => {
    const token = generateMockJwt(admin, 3600)
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(admin))

    render(
      <AuthProvider>
        <PortalLayout>
          <div>Conteúdo</div>
        </PortalLayout>
      </AuthProvider>,
    )

    const link = screen.getByRole('link', { name: /Aplicações/i })
    expect(link).toBeVisible()
    expect(link).toHaveAttribute('href', '/aplicacoes')
  })
})
