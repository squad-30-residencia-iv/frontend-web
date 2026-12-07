import { regionLabel, type CampaignScopeLine } from '../../data/campaignScope'
import { formatRedemptionTargets, formatRedemptionWindows } from '../../data/campaignRedemption'
import type { CampaignDetails, CampaignInfoSection } from '../../types/campaignDetails'
import { ApiCampaignScope } from './model'
import { channelLabels, scopeLocationLabel, mapStatus, formatBenefit } from './listPresentation'
import { money } from './persistRules'
import { ApiValidity, ApiCondition, ApiRedemptionTarget, ApiCampaignDetail, readDetail } from './detailParser'

export function moneyOrNone(value: number | null) {
  return value === null ? 'sem limite' : money.format(value)
}

export function validityText(validity: ApiValidity | null): CampaignDetails['voucherValidity'] {
  if (!validity) return { model: 'Não definida', label: 'A validade ainda não foi gravada', note: '' }
  if (validity.type === 'FixedDate') {
    return { model: 'Data fixa', label: validity.validUntil?.slice(0, 16).replace('T', ' ') ?? 'Não informada', note: '' }
  }
  const unit = validity.unit === 'Hours' ? 'horas' : 'dias'
  const cap = validity.cap ? `Teto em ${validity.cap.slice(0, 16).replace('T', ' ')}` : 'Sem teto'
  return { model: 'Prazo relativo', label: `${validity.amount ?? 0} ${unit} após a emissão`, note: cap }
}

export function conditionText(condition: ApiCondition) {
  if (condition.type === 'PurchaseTotal') return `Compra mínima de ${moneyOrNone(condition.minAmount)}`
  if (condition.type === 'ItemQuantity') return `Quantidade mínima de ${condition.minQuantity ?? 0}`
  if (condition.type === 'Category') return 'Categoria específica'
  if (condition.type === 'Product') return 'Produto específico'
  return condition.type
}

export function apiScopeLines(scopes: readonly ApiCampaignScope[] | undefined): CampaignScopeLine[] {
  if (!scopes?.length) return [{ location: 'Locais', channels: 'Não definidos' }]
  return scopes.map(scope => {
    const location = scope.establishmentId || !scope.regionId ? scopeLocationLabel(scope) : (scope.name ? regionLabel(scope.name) : 'Região')
    const channels = ['Physical', 'Virtual'].filter(channel => scope.channels.includes(channel))
    return { location, channels: channels.map(channel => channelLabels[channel]).join(' e ') || 'Nenhum canal' }
  })
}

export interface RedemptionTargetNames {
  categories: ReadonlyMap<string, string>
  products: ReadonlyMap<string, string>
}

export function redemptionTargetsText(targets: readonly ApiRedemptionTarget[], names?: RedemptionTargetNames) {
  const missing = 'item não encontrado no catálogo'
  const categories = targets.filter(target => target.targetType === 'Category')
    .map(target => (target.categoryId && names?.categories.get(target.categoryId)) || missing)
  const products = targets.filter(target => target.targetType === 'Product')
    .map(target => (target.productId && names?.products.get(target.productId))
      || (target.productCode ? `código ${target.productCode}` : missing))
  return formatRedemptionTargets(categories, products)
}

export function detailSections(campaign: ApiCampaignDetail, names?: RedemptionTargetNames): CampaignInfoSection[] {
  const first = campaign.detailItems[0]
  const application = !first || first.targetType === 'All'
    ? 'Valor total da compra'
    : first.targetType === 'Category' ? 'Categorias específicas' : 'Produtos específicos'
  const audience = campaign.audienceType === 'AllCustomers'
    ? 'Todos os clientes'
    : campaign.audienceType === 'Restricted' ? 'Público restrito' : 'Não definido'
  const perCustomer = campaign.perCustomerVoucherLimit === null ? 'sem limite por cliente' : `${campaign.perCustomerVoucherLimit} por cliente`

  return [
    {
      title: 'Alvos e benefícios',
      items: [
        { label: 'Aplicação do desconto', value: application },
        { label: 'Quantidade máxima / por cliente', value: `${campaign.totalVoucherLimit ?? 0} vouchers / ${perCustomer}` },
        { label: 'Benefício', value: formatBenefit(first) || 'Não informado' },
      ],
    },
    {
      title: 'Regras e público',
      items: [
        { label: 'Público elegível', value: audience },
        { label: 'Condição de geração', value: campaign.conditions.map(conditionText).join(' e ') || 'Nenhuma condição' },
        { label: 'Valor da compra para usar', value: `Compra de ${moneyOrNone(campaign.minPurchaseAmount)} a ${moneyOrNone(campaign.maxPurchaseAmount)} · ${campaign.maxUsesPerVoucher ?? 1} uso(s) por voucher` },
      ],
    },
    {
      title: 'Uso do voucher',
      items: [
        { label: 'Onde usar', value: redemptionTargetsText(campaign.redemptionTargets, names) },
        { label: 'Quando usar', value: formatRedemptionWindows(campaign.redemptionWindows) },
      ],
    },
    {
      title: 'Onde a campanha vale',
      items: apiScopeLines(campaign.scopes).map(line => ({ label: line.location, value: line.channels })),
    },
  ]
}

export function toCampaignDetails(
  value: unknown,
  recentVouchers: CampaignDetails['recentVouchers'] = [],
  names?: RedemptionTargetNames,
): CampaignDetails {
  const campaign = readDetail(value)
  return {
    id: campaign.id,
    category: 'Campanha',
    status: mapStatus(campaign.status),
    name: campaign.name,
    description: campaign.description ?? '',
    benefitLabel: formatBenefit(campaign.detailItems[0]) || undefined,
    startsAt: campaign.startsAt,
    endsAt: campaign.endsAt,
    referenceAt: new Date(Date.now()).toISOString(),
    voucherValidity: validityText(campaign.voucherValidity),
    metrics: {
      issued: campaign.issuedVouchers,
      reserved: campaign.reservedVouchers,
      used: campaign.redeemedVouchers,
      expired: campaign.expiredVouchers,
      issueLimit: campaign.totalVoucherLimit,
    },
    lastUsedVoucher: null,
    recentVouchers,
    info: detailSections(campaign, names),
    rejectionReason: campaign.rejectionReason ?? undefined,
  }
}
