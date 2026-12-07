import { Plus, TriangleAlert, MonitorSmartphone } from 'lucide-react'
import { PortalLayout } from '../components/layout/PortalLayout'
import { PageHeader } from '../components/shared/PageHeader'
import { Button } from '../components/ui/Button'
import { ConfirmationModal } from '../components/ui/ConfirmationModal'
import { EmptyState } from '../components/ui/EmptyState'
import { Loading } from '../components/ui/Loading'
import { Select } from '../components/ui/Select'
import { ApplicationsTable } from '../components/satellite/ApplicationsTable'
import { CreateSatelliteForm } from '../components/satellite/CreateSatelliteForm'
import { SecretRevealModal } from '../components/satellite/SecretRevealModal'
import { useApplications, type ApplicationsPageProps } from '../components/satellite/useApplications'
export type { ApplicationsPageProps } from '../components/satellite/useApplications'
import './ApplicationsPage.css'

export function ApplicationsPage(props: ApplicationsPageProps) {
  const {
    networks,
    selectedNetworkId,
    setSelectedNetworkId,
    state,
    onlyActive,
    setOnlyActive,
    isCreateOpen,
    setIsCreateOpen,
    isCreating,
    appToDeactivate,
    setAppToDeactivate,
    isDeactivating,
    appToRotate,
    setAppToRotate,
    isRotating,
    revealedSecret,
    setRevealedSecret,
    retry,
    stats,
    visibleApps,
    handleCreateApp,
    handleConfirmDeactivate,
    handleConfirmRotate,
    selectedNetworkName,
    networkOptions,
  } = useApplications(props)
  return (
    <PortalLayout activeSection="applications">
      <div className="applications-page" aria-busy={state.status === 'loading'}>
        <PageHeader
          title="Aplicações Satélite"
          subtitle="Gerencie as aplicações e credenciais de integração da rede selecionada."
          breadcrumbs={[{ label: 'Portal', href: '/home' }, { label: 'Aplicações' }]}
          action={
            <Button
              startIcon={Plus}
              onPress={() => setIsCreateOpen(true)}
              aria-label="Cadastrar nova aplicação satélite"
            >
              Nova aplicação
            </Button>
          }
        />

        {/* Indicadores */}
        <section className="applications-summary" aria-label="Indicadores da rede">
          <article className="applications-summary-card">
            <h2>Total na {selectedNetworkName}</h2>
            <strong>{stats.total}</strong>
          </article>
          <article className="applications-summary-card">
            <h2>Aplicações Ativas</h2>
            <strong className="applications-summary-active">{stats.active}</strong>
          </article>
          <article className="applications-summary-card">
            <h2>Aplicações Inativas</h2>
            <strong className="applications-summary-inactive">{stats.inactive}</strong>
          </article>
        </section>

        {/* Barra de Filtro de Rede e Toggle de Ativas */}
        <div className="applications-controls">
          <div className="applications-filter-network">
            <Select
              label="Rede:"
              options={networkOptions}
              selectedKey={selectedNetworkId}
              onSelectionChange={key => setSelectedNetworkId(String(key))}
            />
          </div>

          <label className="applications-view-toggle">
            <input
              type="checkbox"
              checked={onlyActive}
              onChange={e => setOnlyActive(e.target.checked)}
            />
            <span>Exibir apenas aplicações ativas</span>
          </label>
        </div>

        {/* Estados de Carregamento e Tabela */}
        {state.status === 'loading' && (
          <Loading message="Carregando aplicações da rede…" />
        )}

        {state.status === 'error' && (
          <div role="alert">
            <EmptyState
              icon={TriangleAlert}
              title="Não foi possível carregar as aplicações"
              description="Ocorreu um erro ao buscar as aplicações desta rede."
              action={
                <Button variant="secondary" onPress={retry}>
                  Tentar novamente
                </Button>
              }
            />
          </div>
        )}

        {state.status === 'success' && visibleApps.length === 0 && (
          <EmptyState
            icon={MonitorSmartphone}
            title={
              onlyActive
                ? `Nenhuma aplicação ativa encontrada na ${selectedNetworkName}`
                : `Nenhuma aplicação cadastrada na ${selectedNetworkName}`
            }
            description={
              onlyActive
                ? 'Todas as aplicações desta rede estão inativas ou ainda não foram cadastradas.'
                : 'Clique no botão acima para cadastrar a primeira aplicação desta rede.'
            }
            action={
              <Button onPress={() => setIsCreateOpen(true)} startIcon={Plus}>
                Cadastrar aplicação
              </Button>
            }
          />
        )}

        {state.status === 'success' && visibleApps.length > 0 && (
          <ApplicationsTable
            applications={visibleApps}
            onDeactivate={app => setAppToDeactivate(app)}
            onRotateSecret={app => setAppToRotate(app)}
          />
        )}

        {/* Modal: Formulário de Criação */}
        <CreateSatelliteForm
          isOpen={isCreateOpen}
          onOpenChange={setIsCreateOpen}
          onSubmit={handleCreateApp}
          isPending={isCreating}
          defaultNetworkId={selectedNetworkId}
          networks={networks}
        />

        {/* Modal: Confirmação de Inativação */}
        {appToDeactivate && (
          <ConfirmationModal
            isOpen={Boolean(appToDeactivate)}
            onOpenChange={open => !open && setAppToDeactivate(null)}
            action="deactivate"
            itemName={`a aplicação "${appToDeactivate.name}"`}
            onConfirm={handleConfirmDeactivate}
            isPending={isDeactivating}
          />
        )}

        {/* Modal: Confirmação de Rotação de Segredo */}
        {appToRotate && (
          <ConfirmationModal
            isOpen={Boolean(appToRotate)}
            onOpenChange={open => !open && setAppToRotate(null)}
            action="approve"
            itemName={`a rotação de segredo da aplicação "${appToRotate.name}"`}
            onConfirm={handleConfirmRotate}
            isPending={isRotating}
          />
        )}

        {/* Modal: Exibição Única de Segredo */}
        {revealedSecret && (
          <SecretRevealModal
            isOpen={Boolean(revealedSecret)}
            onOpenChange={open => !open && setRevealedSecret(null)}
            clientSecret={revealedSecret.secret}
            title={revealedSecret.title}
            warning={revealedSecret.warning}
          />
        )}
      </div>
    </PortalLayout>
  )

}
