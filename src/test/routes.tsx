import { BrowserRouter } from 'react-router'
import { NavigationBridge } from '../navigation/NavigationBridge'
import { PortalRoutes } from '../navigation/routes'

/** Tabela real sem guarda, exclusivamente para testes de páginas com repositório local. */
export function AppWithoutSessionGuard() {
  return <BrowserRouter>
    <NavigationBridge />
    <PortalRoutes guarded={false} />
  </BrowserRouter>
}
