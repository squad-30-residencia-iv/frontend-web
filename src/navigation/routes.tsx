import { Outlet, useParams, useRoutes, type RouteObject } from 'react-router'
import { ProtectedRoute } from '../components/auth/ProtectedRoute'
import { applicationsPath, customerGroupsPath, registryPath } from '../components/layout/navigation'
import { useAuth } from '../contexts/AuthContext'
import { sessionCampaignRole } from '../data/campaignWorkflow'
import { isCampaignGuid } from '../services/campaigns'
import { ApplicationsPage } from '../pages/ApplicationsPage'
import { AuditOperationDetailsPage } from '../pages/AuditOperationDetailsPage'
import { AuditPage } from '../pages/AuditPage'
import { CampaignDetailsPage } from '../pages/CampaignDetailsPage'
import { CampaignManagementPage } from '../pages/CampaignManagementPage'
import { CampaignNotFoundPage } from '../pages/CampaignNotFoundPage'
import { CreateCampaignPage } from '../pages/CreateCampaignPage'
import { CustomerGroupsPage } from '../pages/CustomerGroupsPage'
import { HomePage } from '../pages/HomePage'
import { LoginPage } from '../pages/LoginPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { RegistryPage } from '../pages/RegistryPage'
import { ReportsPage } from '../pages/ReportsPage'
import { VoucherHistoryPage } from '../pages/VoucherHistoryPage'
import { VoucherLookupPage } from '../pages/VoucherLookupPage'

function ProtectedLayout() {
  return <ProtectedRoute><Outlet /></ProtectedRoute>
}

function CampaignDetailsRoute() {
  const { campaignId = '' } = useParams<'campaignId'>()
  const { user } = useAuth()
  return isCampaignGuid(campaignId)
    ? <CampaignDetailsPage key={campaignId} campaignId={campaignId} actorRole={user ? sessionCampaignRole(user.role) : undefined} />
    : <CampaignNotFoundPage />
}

function CampaignEditRoute() {
  const { campaignId = '' } = useParams<'campaignId'>()
  return isCampaignGuid(campaignId)
    ? <CreateCampaignPage key={campaignId} campaignId={campaignId} />
    : <CampaignNotFoundPage title="Editar rascunho" />
}

function AuditOperationRoute() {
  const { operationId = '' } = useParams<'operationId'>()
  return <AuditOperationDetailsPage key={operationId} operationId={operationId} />
}

function VoucherHistoryRoute() {
  const { voucherId = '' } = useParams<'voucherId'>()
  return <VoucherHistoryPage key={voucherId} voucherId={voucherId} />
}

/** A mesma tabela atende os testes de páginas; somente a produção aplica as guardas. */
function createRoutes(guarded: boolean): RouteObject[] {
  return [
    { path: '/', element: <LoginPage />, caseSensitive: true },
    { path: '/login', element: <LoginPage />, caseSensitive: true },
    {
      element: guarded ? <ProtectedLayout /> : <Outlet />,
      children: [
        { path: '/home', element: <HomePage />, caseSensitive: true },
        { path: '/campanhas', element: <CampaignManagementPage />, caseSensitive: true },
        { path: '/campanhas/nova', element: <CreateCampaignPage />, caseSensitive: true },
        { path: '/campanhas/:campaignId', element: <CampaignDetailsRoute />, caseSensitive: true },
        { path: '/campanhas/:campaignId/editar', element: <CampaignEditRoute />, caseSensitive: true },
        { path: '/vouchers', element: <VoucherLookupPage />, caseSensitive: true },
        { path: '/vouchers/:voucherId/historico', element: <VoucherHistoryRoute />, caseSensitive: true },
        { path: '/auditoria', element: <AuditPage />, caseSensitive: true },
        { path: '/auditoria/:operationId', element: <AuditOperationRoute />, caseSensitive: true },
        { path: '/relatorios', element: <ReportsPage />, caseSensitive: true },
        { path: registryPath, element: <RegistryPage />, caseSensitive: true },
        { path: customerGroupsPath, element: <CustomerGroupsPage />, caseSensitive: true },
        {
          path: applicationsPath,
          element: guarded ? <ProtectedRoute allowedRoles={['administrador']}><ApplicationsPage /></ProtectedRoute> : <ApplicationsPage />,
          caseSensitive: true,
        },
      ],
    },
    { path: '*', element: <NotFoundPage /> },
  ]
}

const portalRoutes = createRoutes(true)
const pageTestRoutes = createRoutes(false)

export function PortalRoutes({ guarded = true }: { guarded?: boolean }) {
  return useRoutes(guarded ? portalRoutes : pageTestRoutes)
}
