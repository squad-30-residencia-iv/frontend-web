import { newCampaignBenefits } from '../../data/campaignBenefits'
import { newCampaignRules } from '../../data/campaignRules'
import { newCampaignScope } from '../../data/campaignScope'
import { isValidTime, newCampaignRedemption } from '../../data/campaignRedemption'
import type { CampaignChannel, CampaignStatus, CampaignDraft } from '../../types/campaign'
import { ApiCampaignScope, ApiCustomerGroupLink } from './model'
import { apiChannels } from './persistRules'
import { ApiCampaignDetail, readDetail } from './detailParser'

export interface EditableCampaign {
  id: string
  name: string
  status: CampaignStatus
  description: string | null
  draft: CampaignDraft
  /** O que a tela não representa e será substituído ao salvar (D-2). */
  notices: string[]
  customerGroups: ApiCustomerGroupLink[]
  uniqueCustomerCount: number
}

export const moneyText = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false })

export const amountText = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2, useGrouping: false })

export function draftChannels(channels: readonly string[]): CampaignChannel[] {
  return (['physical', 'virtual'] as const).filter(channel => channels.includes(apiChannels[channel]))
}

export function draftBenefits(campaign: ApiCampaignDetail, notices: string[]): CampaignDraft['benefits'] {
  const benefits = newCampaignBenefits()
  const items = campaign.detailItems
  const first = items[0]

  if (first) {
    benefits.discountType = first.benefitType === 'FixedAmount' ? 'fixed' : 'percentage'
    if (benefits.discountType === 'percentage') benefits.percentage = amountText.format(first.benefitValue)
    else benefits.fixedAmount = moneyText.format(first.benefitValue)

    if (items.some(item => item.benefitType !== first.benefitType || item.benefitValue !== first.benefitValue)) {
      notices.push('Os alvos têm benefícios diferentes; ao salvar, todos ficam com o benefício do primeiro.')
    }
    if (first.targetType === 'Category' || first.targetType === 'Product') {
      const targetType = first.targetType === 'Category' ? 'category' : 'product'
      benefits.application = 'specific'
      benefits.targetType = targetType
      benefits.targetIds = items.flatMap(item => {
        const id = targetType === 'category' ? item.categoryId : item.productId
        return item.targetType === first.targetType && id ? [id] : []
      })
      if (targetType === 'product') {
        benefits.productCodes = items
          .flatMap(item => item.targetType === 'Product' && item.productCode ? [item.productCode] : [])
          .join('\n')
      }
      if (items.some(item => item.targetType !== first.targetType)) {
        notices.push('A campanha mistura tipos de alvo; ao salvar, ficam só os do mesmo tipo do primeiro.')
      }
    }
  }

  benefits.maxVouchers = campaign.totalVoucherLimit ? String(campaign.totalVoucherLimit) : ''
  benefits.limitPerCustomer = campaign.perCustomerVoucherLimit ? String(campaign.perCustomerVoucherLimit) : '1'
  if (campaign.customerGroups?.length) {
    benefits.generationMode = 'batch'
    benefits.quantityPerCustomer = campaign.perCustomerVoucherLimit ? String(campaign.perCustomerVoucherLimit) : ''
  }
  return benefits
}

export function draftRules(campaign: ApiCampaignDetail, notices: string[]): CampaignDraft['rules'] {
  const rules = newCampaignRules()
  rules.audience = campaign.audienceType === 'AllCustomers' ? 'all' : ''
  rules.conditions = campaign.conditions.flatMap((condition, index) =>
    condition.type === 'PurchaseTotal' && condition.minAmount !== null
      ? [{ id: `condition-${index + 1}`, type: 'purchase-total' as const, operator: 'gte' as const, value: moneyText.format(condition.minAmount) }]
      : [])
  if (campaign.conditions.some(condition => condition.type !== 'PurchaseTotal')) {
    notices.push('Condições de categoria, produto ou quantidade não aparecem nesta tela e serão removidas ao salvar.')
  }
  rules.restrictions = campaign.minPurchaseAmount !== null || campaign.maxPurchaseAmount !== null
    ? [{
        id: 'restriction-1',
        type: 'purchase-value' as const,
        minimum: moneyText.format(campaign.minPurchaseAmount ?? 0),
        maximum: campaign.maxPurchaseAmount !== null ? moneyText.format(campaign.maxPurchaseAmount) : '',
      }]
    : []
  return rules
}

export function draftScope(scopes: readonly ApiCampaignScope[], notices: string[]): CampaignDraft['scope'] {
  const scope = newCampaignScope()
  const network = scopes.find(item => !item.regionId && !item.establishmentId)
  const stores = scopes.filter(item => item.establishmentId)

  if (scopes.some(item => item.regionId)) {
    notices.push('Regiões gravadas no escopo não aparecem nesta tela e serão substituídas ao salvar.')
  }
  if (network) {
    return { ...scope, mode: 'network', networkChannels: draftChannels(network.channels) }
  }
  if (stores.length) {
    return {
      ...scope,
      mode: 'stores',
      storeIds: stores.flatMap(item => item.establishmentId ? [item.establishmentId] : []),
      storeChannels: draftChannels(stores.flatMap(item => item.channels)),
    }
  }
  return scope
}

export function draftRedemption(campaign: ApiCampaignDetail, notices: string[]): CampaignDraft['redemption'] {
  const redemption = newCampaignRedemption()
  redemption.categoryIds = campaign.redemptionTargets.flatMap(target => target.targetType === 'Category' && target.categoryId ? [target.categoryId] : [])
  redemption.productIds = campaign.redemptionTargets.flatMap(target => target.targetType === 'Product' && target.productId ? [target.productId] : [])
  if (campaign.redemptionTargets.some(target => target.targetType === 'Product' && !target.productId)) {
    notices.push('Produtos de uso gravados só por código não aparecem nesta tela e serão removidos ao salvar.')
  }
  redemption.windows = campaign.redemptionWindows.map((window, index) => ({ id: `redemption-window-${index + 1}`, ...window }))
  if (redemption.windows.some(window => !window.days.length || !isValidTime(window.start) || !isValidTime(window.end))) {
    notices.push('Uma janela de uso gravada está incompleta; confira os dias e horários antes de salvar.')
  }
  return redemption
}

export function campaignToDraft(value: unknown): Omit<EditableCampaign, 'id' | 'name' | 'status' | 'description'> {
  const campaign = readDetail(value)
  const notices: string[] = []
  const validity = campaign.voucherValidity
  const relativeDays = validity?.type === 'Relative' && validity.unit === 'Days' ? validity.amount : null

  if (validity && relativeDays === null) {
    notices.push('A validade gravada (data fixa ou em horas) não aparece nesta tela e será trocada pelo prazo em dias ao salvar.')
  }
  if (validity?.cap) notices.push('O teto da validade gravado será removido ao salvar.')

  const draft: CampaignDraft = {
    information: {
      name: campaign.name,
      start: campaign.startsAt.slice(0, 16),
      end: campaign.endsAt.slice(0, 16),
      voucherModel: 'relative',
      voucherDurationDays: relativeDays ? String(relativeDays) : '',
      voucherCap: 'unlimited',
    },
    benefits: draftBenefits(campaign, notices),
    rules: draftRules(campaign, notices),
    scope: draftScope(campaign.scopes ?? [], notices),
    redemption: draftRedemption(campaign, notices),
  }

  return {
    draft,
    notices,
    customerGroups: campaign.customerGroups ?? [],
    uniqueCustomerCount: campaign.uniqueCustomerCount ?? 0,
  }
}
