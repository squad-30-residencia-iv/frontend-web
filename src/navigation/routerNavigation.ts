import type { NavigateFunction } from 'react-router'

let routerNavigate: NavigateFunction | null = null

/** Adapta os callbacks e serviços existentes ao Router sem reescrever cada página. */
export function registerRouterNavigation(navigate: NavigateFunction) {
  routerNavigate = navigate
  return () => { if (routerNavigate === navigate) routerNavigate = null }
}

export function navigateWithRouter(path: string, state: unknown, replace: boolean) {
  if (routerNavigate) {
    void routerNavigate(path, { state, replace })
    return
  }
  // Componentes/serviços isolados não têm árvore de rotas para atualizar.
  if (replace) window.history.replaceState(state, '', path)
  else window.history.pushState(state, '', path)
}

/** Estado de UI do Router; aceita também entradas antigas anteriores à migração. */
export function readNavigationState(): unknown {
  const state: unknown = window.history.state
  if (state && typeof state === 'object' && 'usr' in state) return state.usr
  return state
}
