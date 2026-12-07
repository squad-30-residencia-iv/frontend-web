import { navigateWithRouter } from './routerNavigation'

// Troca a rota atual sem empilhar uma nova entrada.
export function replaceRoute(path: string, state: unknown = null) {
  navigateWithRouter(path, state, true)
}
