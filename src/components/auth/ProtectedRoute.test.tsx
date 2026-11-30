import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { AuthProvider } from '../../contexts/AuthContext'
import { signInForTest } from '../../test/session'
import { ProtectedRoute } from './ProtectedRoute'

const page = <h1>Página protegida</h1>

describe('ProtectedRoute (US-039, F-08)', () => {
  beforeEach(() => {
    localStorage.clear()
    window.history.replaceState(null, '', '/campanhas?status=active')
  })

  it('sem AuthProvider, não mostra a página', () => {
    render(<ProtectedRoute>{page}</ProtectedRoute>)

    expect(screen.queryByRole('heading', { name: 'Página protegida' })).not.toBeInTheDocument()
    expect(window.location.pathname).toBe('/campanhas')
  })

  it('com AuthProvider e sem sessão, não mostra a página e leva ao login com a volta', async () => {
    render(<AuthProvider><ProtectedRoute>{page}</ProtectedRoute></AuthProvider>)

    expect(screen.queryByRole('heading', { name: 'Página protegida' })).not.toBeInTheDocument()
    await waitFor(() => expect(window.location.pathname).toBe('/login'))
    expect(new URLSearchParams(window.location.search).get('from')).toBe('/campanhas?status=active')
  })

  it('com sessão de um papel fora da lista, mostra acesso não autorizado', () => {
    signInForTest('analista@portal.dev')

    render(<AuthProvider><ProtectedRoute allowedRoles={['administrador']}>{page}</ProtectedRoute></AuthProvider>)

    expect(screen.getByRole('heading', { name: 'Acesso não autorizado' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Página protegida' })).not.toBeInTheDocument()
  })

  it('com sessão, mostra a página', () => {
    signInForTest('gestor@portal.dev')

    render(<AuthProvider><ProtectedRoute>{page}</ProtectedRoute></AuthProvider>)

    expect(screen.getByRole('heading', { name: 'Página protegida' })).toBeVisible()
    expect(window.location.pathname).toBe('/campanhas')
  })
})
