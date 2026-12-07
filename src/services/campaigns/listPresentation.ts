import type { Campaign, CampaignStatus } from '../../types/campaign'
import type { FeaturedCampaign, HomeCampaign, HomeOverview } from '../../types/home'
import { ApiCampaignItem, ApiCampaignScope, ApiCampaign, statusByApiName, amountFormat, limitShare } from './model'

export const channelLabels: Record<string, string> = { Physical: 'Físico', Virtual: 'Virtual' }

export function scopeLocationLabel(scope: ApiCampaignScope): string {
  if (!scope.regionId && !scope.establishmentId) return 'Toda a rede'
  if (scope.establishmentId) return scope.code ? `${scope.code} — ${scope.name ?? 'Loja'}` : scope.name ?? 'Loja'
  return scope.name ?? 'Região'
}

export function scopeSummary(scopes: readonly ApiCampaignScope[] | undefined): string {
  if (!scopes?.length) return 'Não definido'
  if (scopes.some(scope => !scope.regionId && !scope.establishmentId)) return 'Rede'
  if (scopes.length === 1) return scopeLocationLabel(scopes[0])
  return `${scopes.length} locais`
}

export function businessDate(value: string): string {
  return value.slice(0, 10)
}

export function mapStatus(status: string): CampaignStatus {
  if (!Object.hasOwn(statusByApiName, status)) throw new Error('Status inesperado do servidor.')
  return statusByApiName[status]
}

export function formatBenefit(item: ApiCampaignItem | undefined): string {
  if (!item) return ''
  const amount = amountFormat.format(item.benefitValue)
  if (item.benefitType === 'Percentage') return `${amount}% OFF`
  if (item.benefitType === 'FixedAmount') return `R$ ${amount} OFF`
  return ''
}

export function toListCampaign(campaign: ApiCampaign): Campaign {
  return {
    id: campaign.id,
    name: campaign.name,
    start: businessDate(campaign.startsAt),
    end: businessDate(campaign.endsAt),
    scope: scopeSummary(campaign.scopes),
    vouchers: campaign.totalVoucherLimit ?? 0,
    usage: limitShare(campaign.issuedVouchers, campaign.reservedVouchers, campaign.totalVoucherLimit),
    status: mapStatus(campaign.status),
  }
}

export function toHomeOverview(campaigns: readonly ApiCampaign[]): HomeOverview {
  const cards: HomeCampaign[] = campaigns.map(campaign => {
    const list = toListCampaign(campaign)
    return {
      ...list,
      description: campaign.description ?? '',
      categoryId: campaign.items.find(item => item.categoryId)?.categoryId ?? 'uncategorized',
      benefit: formatBenefit(campaign.items[0]),
    }
  })
  const first = cards[0]
  const featured: FeaturedCampaign | null = first
    ? {
        id: first.id,
        title: first.name,
        description: first.description,
        benefit: first.benefit,
        start: first.start,
        end: first.end,
        ctaLabel: 'Ver campanha',
        ctaPath: `/campanhas/${first.id}`,
      }
    : null

  return { featured, categories: [], campaigns: cards }
}
