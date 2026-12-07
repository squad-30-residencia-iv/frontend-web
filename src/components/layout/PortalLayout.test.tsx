import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { AuthProvider } from '../../contexts/AuthContext'
import { USER_KEY } from '../../services/tokenStorage'
import { signInForTest } from '../../test/session'
import { PortalLayout } from './PortalLayout'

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
    signInForTest()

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
    signInForTest('gestor@portal.dev')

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
    signInForTest(email)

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
    signInForTest()

    render(
      <AuthProvider>
        <PortalLayout>
          <div>Conteúdo</div>
        </PortalLayout>
      </AuthProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Sair' }))

    expect(localStorage.getItem('portal:auth:token')).toBeNull()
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
    signInForTest()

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
    signInForTest('admin@portal.dev')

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
