import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { Copy, Info, SquarePen } from 'lucide-react'
import { PageHeader } from '../components/shared/PageHeader'
import { PortalLayout } from '../components/layout/PortalLayout'
import { CampaignActionsMenu } from '../components/campaigns/CampaignActionsMenu'
import { CampaignActionDialog, type SelectedCampaignAction } from '../components/campaigns/CampaignActionDialog'
import { DuplicateCampaignDialog } from '../components/campaigns/DuplicateCampaignDialog'
import { FeedbackAlert } from '../components/ui/FeedbackAlert'
import { getCampaignRevision, subscribeCampaigns } from '../data/campaignRepository'
import { campaignActionLabels, getCampaignActions } from '../data/campaignWorkflow'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { Loading } from '../components/ui/Loading'
import { useFeedback } from '../components/ui/useFeedback'
import { getCampaignDetails } from '../data/campaignDetails'
import { decideCampaign, fetchCampaignDetails, isCampaignGuid } from '../services/campaigns'
import { navigate } from '../navigation/navigate'
import { CampaignNotFoundPage } from './CampaignNotFoundPage'
import { type CampaignRole } from '../types/campaign'
import { type CampaignDetails } from '../types/campaignDetails'
import {
  formatDateTime,
  CampaignSummaryCard,
  CampaignMetricCards,
  CampaignSchedulePanels,
  VoucherTable,
  CampaignInfoSections,
} from '../components/campaigns/details/CampaignDetailsPanels'
import './CampaignDetailsPage.css'

export interface CampaignDetailsPageProps {
  campaignId: string
  actorRole: CampaignRole | null
}

const campaignsPath = '/campanhas'
const title = 'Detalhes da campanha'

export function CampaignDetailsPage({ campaignId, actorRole }: CampaignDetailsPageProps) {
  const role = actorRole ?? null
  const feedback = useFeedback()
  const fromApi = isCampaignGuid(campaignId)
  const revision = useSyncExternalStore(subscribeCampaigns, getCampaignRevision)
  const localDetails = useMemo(() => fromApi ? null : getCampaignDetails(campaignId), [campaignId, fromApi, revision])
  const [remoteDetails, setRemoteDetails] = useState<CampaignDetails | null>(null)
  const [remotePhase, setRemotePhase] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)
  const [selectedAction, setSelectedAction] = useState<SelectedCampaignAction | null>(null)
  const [duplicateOpen, setDuplicateOpen] = useState(false)
  const details = fromApi ? remoteDetails : localDetails

  useEffect(() => {
    if (!fromApi) return
    let cancelled = false
    setRemotePhase('loading')
    fetchCampaignDetails(campaignId)
      .then(next => {
        if (cancelled) return
        setRemoteDetails(next)
        setRemotePhase(next ? 'ready' : 'missing')
      })
      .catch(() => { if (!cancelled) setRemotePhase('error') })
    return () => { cancelled = true }
  }, [campaignId, fromApi, attempt])

  function handleComingSoon() {
    feedback.info({
      title: 'Ação em breve',
      description: 'A edição da campanha estará disponível em uma próxima etapa.',
    })
  }

  const breadcrumbs = [
    { label: 'Portal' },
    { label: 'Campanhas', href: campaignsPath },
    { label: title },
  ]

  if (fromApi && remotePhase === 'loading') {
    return <PortalLayout activeSection="campaigns">
      <PageHeader title={title} breadcrumbs={breadcrumbs} />
      <Loading message="Carregando campanha…" />
    </PortalLayout>
  }

  if (fromApi && remotePhase === 'error') {
    return <PortalLayout activeSection="campaigns">
      <PageHeader title={title} breadcrumbs={breadcrumbs} />
      <EmptyState
        title="Não foi possível carregar a campanha"
        description="Verifique sua conexão e tente novamente."
        action={<Button variant="secondary" onPress={() => setAttempt(current => current + 1)}>Tentar novamente</Button>}
      />
    </PortalLayout>
  }

  if (!details) {
    return <CampaignNotFoundPage title={title} />
  }

  const actions = getCampaignActions(details.status, role)
  // Analista e gestor editam o rascunho; fora dele a mecânica congela e mudar exige outra campanha (D6).
  const canChange = fromApi && role !== null
  const isDraft = details.status === 'draft'

  return <PortalLayout activeSection="campaigns">
    <PageHeader
      title={title}
      breadcrumbs={breadcrumbs}
      action={<div className="details-actions">
        {actions.map(action => <Button
          key={action}
          className="details-action"
          variant="secondary"
          onPress={() => setSelectedAction({ campaign: details, action })}
        >{campaignActionLabels[action]}</Button>)}
        {canChange && isDraft && <Button
          className="details-action"
          variant="secondary"
          startIcon={SquarePen}
          onPress={() => navigate(`/campanhas/${details.id}/editar`)}
        >Editar rascunho</Button>}
        {canChange && !isDraft && <Button
          className="details-action"
          variant="secondary"
          startIcon={Copy}
          onPress={() => setDuplicateOpen(true)}
        >Duplicar</Button>}
        {!fromApi && <Button
          className="details-action"
          variant="secondary"
          startIcon={SquarePen}
          onPress={handleComingSoon}
        >Editar campanha</Button>}
        {!fromApi && <CampaignActionsMenu campaign={details} role={role} onAction={action => setSelectedAction({ campaign: details, action })} />}
      </div>}
    />
    <div className="details-page">
      <CampaignSummaryCard details={details} />
      {details.status === 'rejected' && details.rejectionReason && <FeedbackAlert type="info" title="Motivo da reprovação" description={details.rejectionReason} />}
      {canChange && !isDraft && <FeedbackAlert
        type="info"
        title="Configuração congelada"
        description="Fora de rascunho a campanha não se edita. Para mudar alvos, quantidades, regras ou onde a campanha vale, duplique-a: a cópia nasce em rascunho."
      />}
      {fromApi ? <p className="details-notice">
        <Info size={14} aria-hidden="true" />
        Vouchers e desempenho ainda não vêm da API. A configuração abaixo é a gravada no rascunho.
      </p> : <p className="details-notice">
        <Info size={14} aria-hidden="true" />
        Dados de demonstração: desempenho, vouchers e configuração ilustrativos. Referência temporal: {formatDateTime(details.referenceAt, ', ')}.
      </p>}
      <CampaignMetricCards details={details} illustrative={!fromApi} />
      <CampaignSchedulePanels details={details} fromApi={fromApi} />
      <VoucherTable vouchers={details.recentVouchers} totalIssued={details.metrics.issued} illustrative={!fromApi} />
      <CampaignInfoSections sections={details.info} illustrative={!fromApi} />
    </div>
    <CampaignActionDialog
      selected={selectedAction}
      role={role}
      onClose={() => setSelectedAction(null)}
      perform={fromApi ? async input => {
        setRemoteDetails(await decideCampaign(input.campaignId, input.action, input.reason))
      } : undefined}
      descriptions={fromApi ? { approve: 'A aprovação registra a decisão. Com início futuro a campanha fica agendada; se a vigência já começou, fica ativa.' } : undefined}
    />
    <DuplicateCampaignDialog campaign={duplicateOpen ? details : null} onClose={() => setDuplicateOpen(false)} />
  </PortalLayout>
}
