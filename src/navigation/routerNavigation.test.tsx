import { act, render, screen, waitFor } from '@testing-library/react'
import { BrowserRouter, useLocation } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NavigationBridge } from './NavigationBridge'
import { navigate } from './navigate'
import { replaceRoute } from './replaceRoute'
import { readNavigationState } from './routerNavigation'

function LocationProbe() {
  const location = useLocation()
  return <output data-testid="location">{JSON.stringify(location)}</output>
}

afterEach(() => { window.history.replaceState(null, '', '/') })

describe('Navegação com React Router', () => {
  it('preserva query, hash e estado, diferencia push/replace e acompanha Voltar/Avançar sem eventos sintéticos', async () => {
    window.history.replaceState(null, '', '/home')
    render(<BrowserRouter><NavigationBridge /><LocationProbe /></BrowserRouter>)
    const popstate = vi.fn()
    window.addEventListener('popstate', popstate)
    try {
      const initialLength = window.history.length
      act(() => navigate('/campanhas?status=active#lista', { page: 2 }))
      expect(screen.getByTestId('location')).toHaveTextContent('"pathname":"/campanhas"')
      expect(screen.getByTestId('location')).toHaveTextContent('"search":"?status=active"')
      expect(screen.getByTestId('location')).toHaveTextContent('"hash":"#lista"')
      expect(readNavigationState()).toEqual({ page: 2 })
      expect(window.history.length).toBe(initialLength + 1)
      act(() => replaceRoute('/campanhas?status=paused#lista', { page: 1 }))
      expect(window.location.search).toBe('?status=paused')
      expect(readNavigationState()).toEqual({ page: 1 })
      expect(window.history.length).toBe(initialLength + 1)
      expect(popstate).not.toHaveBeenCalled()
      act(() => { window.history.back() })
      await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('"pathname":"/home"'))
      act(() => { window.history.forward() })
      await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('"search":"?status=paused"'))
      expect(readNavigationState()).toEqual({ page: 1 })
    } finally { window.removeEventListener('popstate', popstate) }
  })

  it('não zera a rolagem ao substituir filtros na mesma página', () => {
    window.history.replaceState(null, '', '/home')
    render(<BrowserRouter><NavigationBridge /><LocationProbe /></BrowserRouter>)
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    scroll.mockClear()
    try {
      act(() => navigate('/campanhas'))
      expect(scroll).toHaveBeenCalledTimes(1)
      act(() => replaceRoute('/campanhas?status=Active'))
      expect(scroll).toHaveBeenCalledTimes(1)
    } finally { scroll.mockRestore() }
  })

  it('fora do Router mantém os helpers isolados e lê o estado legado sem emitir popstate', () => {
    const popstate = vi.fn()
    window.addEventListener('popstate', popstate)
    try {
      navigate('/auditoria', { page: 3 })
      expect(readNavigationState()).toEqual({ page: 3 })
      replaceRoute('/login')
      expect(window.location.pathname).toBe('/login')
      expect(readNavigationState()).toBeNull()
      expect(popstate).not.toHaveBeenCalled()
    } finally { window.removeEventListener('popstate', popstate) }
  })
})
