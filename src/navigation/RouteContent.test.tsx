import { lazy, type ComponentType } from 'react'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RouteContent } from './RouteContent'
import { ProtectedRoute } from '../components/auth/ProtectedRoute'
import { AuthContext } from '../contexts/AuthContext'
import { mockUsers } from '../mocks/handlers/auth'

describe('Conteúdo de rotas sob demanda', () => {
  it('mostra carregamento e só apresenta a página depois que seu módulo chega', async () => {
    let resolve!: (module: { default: ComponentType }) => void
    const Page = lazy(() => new Promise<{ default: ComponentType }>(done => { resolve = done }))
    render(<RouteContent><Page /></RouteContent>)
    expect(screen.getByRole('status')).toHaveTextContent('Carregando página…')
    await act(async () => { resolve({ default: () => <h1>Página carregada</h1> }) })
    expect(await screen.findByRole('heading', { name: 'Página carregada' })).toBeVisible()
    expect(screen.queryByText('Carregando página…')).not.toBeInTheDocument()
  })

  it('apresenta recuperação quando o download falha, em vez de tela em branco', async () => {
    const errorLog = vi.spyOn(console, 'error').mockImplementation(() => {})
    const reload = vi.fn()
    const Page = lazy(() => Promise.reject(new Error('Falha ao baixar módulo')))
    try {
      render(<RouteContent onReload={reload}><Page /></RouteContent>)
      expect(await screen.findByRole('heading', { name: 'Não foi possível abrir esta página' })).toBeVisible()
      await userEvent.setup().click(screen.getByRole('button', { name: 'Recarregar página' }))
      expect(reload).toHaveBeenCalledOnce()
    } finally { errorLog.mockRestore() }
  })

  it('não inicia o carregamento da página quando a guarda não permite renderizá-la', () => {
    const load = vi.fn(async () => ({ default: () => <h1>Página privada</h1> }))
    const Page = lazy(load)
    render(<RouteContent><ProtectedRoute><Page /></ProtectedRoute></RouteContent>)
    expect(load).not.toHaveBeenCalled()
    expect(screen.queryByText('Página privada')).not.toBeInTheDocument()
  })

  it('não baixa a página administrativa para um analista', () => {
    const load = vi.fn(async () => ({ default: () => <h1>Administração</h1> }))
    const Page = lazy(load)
    const user = mockUsers['analista@portal.dev'].user
    render(<AuthContext.Provider value={{ user, isAuthenticated: true, isLoading: false, login: vi.fn(), logout: vi.fn() }}>
      <RouteContent><ProtectedRoute allowedRoles={['administrador']}><Page /></ProtectedRoute></RouteContent>
    </AuthContext.Provider>)
    expect(screen.getByRole('heading', { name: 'Acesso não autorizado' })).toBeVisible()
    expect(load).not.toHaveBeenCalled()
  })
})
