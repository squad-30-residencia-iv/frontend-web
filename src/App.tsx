import { BrowserRouter } from 'react-router'
import { NavigationBridge } from './navigation/NavigationBridge'
import { PortalRoutes } from './navigation/routes'

export function App() {
  return <BrowserRouter>
    <NavigationBridge />
    <PortalRoutes />
  </BrowserRouter>
}
