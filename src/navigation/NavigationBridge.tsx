import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate, useNavigationType } from 'react-router'
import { registerRouterNavigation } from './routerNavigation'

export function NavigationBridge() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const navigationType = useNavigationType()
  const previousPath = useRef(pathname)

  // Fica disponível antes dos efeitos de autenticação e redirecionamento das páginas.
  useLayoutEffect(() => registerRouterNavigation(navigate), [navigate])

  useEffect(() => {
    if (previousPath.current !== pathname && navigationType !== 'POP') window.scrollTo(0, 0)
    previousPath.current = pathname
  }, [pathname, navigationType])

  return null
}
