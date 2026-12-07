import { navigateWithRouter } from './routerNavigation'

export function navigate(path: string, state: unknown = null) {
  navigateWithRouter(path, state, false)
}
