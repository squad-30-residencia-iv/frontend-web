import { useSyncExternalStore, type ReactElement } from 'react'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { ApplicationsPage } from './pages/ApplicationsPage'
import { AuditOperationDetailsPage } from './pages/AuditOperationDetailsPage'
import { AuditPage } from './pages/AuditPage'
import { CampaignDetailsPage } from './pages/CampaignDetailsPage'
import { CampaignManagementPage } from './pages/CampaignManagementPage'
import { CampaignNotFoundPage } from './pages/CampaignNotFoundPage'
import { CreateCampaignPage } from './pages/CreateCampaignPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { RegistryPage } from './pages/RegistryPage'
import { ReportsPage } from './pages/ReportsPage'
import { SectionPlaceholderPage, type PlaceholderSection } from './pages/SectionPlaceholderPage'
import { VoucherHistoryPage } from './pages/VoucherHistoryPage'
import { VoucherLookupPage } from './pages/VoucherLookupPage'
import { useAuth } from './contexts/AuthContext'
import { sessionCampaignRole } from './data/campaignWorkflow'
import { applicationsPath, customerGroupsPath, registryPath } from './components/layout/navigation'
import { CustomerGroupsPage } from './pages/CustomerGroupsPage'
import { isCampaignGuid } from './services/campaigns'
import type { UserRole } from './services/auth.types'

const campaignDetailsPattern = /^\/campanhas\/([^/]+)$/
const campaignEditPattern = /^\/campanhas\/([^/]+)\/editar$/

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

const placeholderRoutes: Record<string, PlaceholderSection> = {}

function subscribeToPathname(onChange: () => void) {
  window.addEventListener('popstate', onChange)
  return () => window.removeEventListener('popstate', onChange)
}

function getPathname() {
  return window.location.pathname.replace(/\/$/, '')
}

/** Caminho atual da barra de endereço, sem a barra final; atualiza com navigate e com o Voltar do navegador. */
export function usePathname() {
  return useSyncExternalStore(subscribeToPathname, getPathname)
}

function CampaignDetailsRoute({ campaignId }: { campaignId: string }) {
  const { user } = useAuth()
  return <CampaignDetailsPage campaignId={campaignId} actorRole={user ? sessionCampaignRole(user.role) : undefined} />
}

export interface ResolvedRoute {
  element: ReactElement
  /** Página aberta sem sessão (o login). As demais passam pela ProtectedRoute. */
  isPublic?: boolean
  allowedRoles?: readonly UserRole[]
}

/**
 * Tabela de rotas do portal: a página de cada caminho, sem a guarda de sessão. O App aplica a ProtectedRoute
 * (US-039, F-08); os testes de página no modo de demonstração usam a tabela direto (src/test/routes.tsx).
 */
export function resolveRoute(pathname: string): ResolvedRoute {
  if (pathname === applicationsPath) return { element: <ApplicationsPage />, allowedRoles: ['administrador'] }
  if (pathname === '/auditoria') return { element: <AuditPage /> }

  const auditOperationMatch = /^\/auditoria\/([^/]+)$/.exec(pathname)
  if (auditOperationMatch) {
    return {
      element: <AuditOperationDetailsPage key={auditOperationMatch[1]} operationId={safeDecode(auditOperationMatch[1])} />,
    }
  }

  if (pathname === '/vouchers') return { element: <VoucherLookupPage /> }

  const voucherHistoryMatch = /^\/vouchers\/([^/]+)\/historico$/.exec(pathname)
  if (voucherHistoryMatch) {
    return { element: <VoucherHistoryPage key={voucherHistoryMatch[1]} voucherId={safeDecode(voucherHistoryMatch[1])} /> }
  }

  if (pathname === '/home') return { element: <HomePage /> }
  if (pathname === '/relatorios') return { element: <ReportsPage /> }
  // A tela mostra "Acesso restrito" a quem não é administrador, dentro do layout do portal.
  if (pathname === customerGroupsPath) return { element: <CustomerGroupsPage /> }
  if (pathname === registryPath) return { element: <RegistryPage /> }
  if (pathname === '/campanhas/nova') return { element: <CreateCampaignPage /> }
  if (pathname === '/campanhas') return { element: <CampaignManagementPage /> }

  // O id da campanha na URL só vale como Guid (US-039, F-03): outro segmento é "não encontrada", sem chamar a API.
  const campaignEditMatch = campaignEditPattern.exec(pathname)
  if (campaignEditMatch) {
    const campaignId = safeDecode(campaignEditMatch[1])
    return {
      element: isCampaignGuid(campaignId)
        ? <CreateCampaignPage key={campaignId} campaignId={campaignId} />
        : <CampaignNotFoundPage title="Editar rascunho" />,
    }
  }

  const campaignDetailsMatch = campaignDetailsPattern.exec(pathname)
  if (campaignDetailsMatch) {
    const campaignId = safeDecode(campaignDetailsMatch[1])
    return { element: isCampaignGuid(campaignId) ? <CampaignDetailsRoute campaignId={campaignId} /> : <CampaignNotFoundPage /> }
  }

  if (pathname in placeholderRoutes) return { element: <SectionPlaceholderPage section={placeholderRoutes[pathname]} /> }

  return { element: <LoginPage />, isPublic: true }
}

export function App() {
  const route = resolveRoute(usePathname())

  if (route.isPublic) return route.element

  return <ProtectedRoute allowedRoles={route.allowedRoles}>{route.element}</ProtectedRoute>
}
