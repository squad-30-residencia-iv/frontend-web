import { PortalLayout } from '../components/layout/PortalLayout'
import { PageHeader } from '../components/shared/PageHeader'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { navigate } from '../navigation/navigate'

const campaignsPath = '/campanhas'

export interface CampaignNotFoundPageProps {
  title?: string
}

/**
 * Campanha inexistente ou endereço inválido (US-039, F-03). O App usa esta página quando o segmento de
 * /campanhas/:id não é um Guid, sem chamar a API; a página de detalhes usa quando a campanha não existe.
 */
export function CampaignNotFoundPage({ title = 'Detalhes da campanha' }: CampaignNotFoundPageProps) {
  return <PortalLayout activeSection="campaigns">
    <PageHeader
      title={title}
      breadcrumbs={[{ label: 'Portal' }, { label: 'Campanhas', href: campaignsPath }, { label: title }]}
    />
    <EmptyState
      title="Campanha não encontrada"
      description="Verifique o endereço ou volte para a listagem de campanhas."
      action={<Button variant="secondary" onPress={() => navigate(campaignsPath)}>Voltar para campanhas</Button>}
    />
  </PortalLayout>
}
