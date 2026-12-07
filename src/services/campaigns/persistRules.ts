import { ApiProblemError } from '../problemDetails'
import { parseDiscount, parseProductCodes } from '../../data/campaignBenefits'
import { storeScopeChannels, type CampaignStore } from '../../data/campaignScope'
import { sortWeekdays } from '../../data/campaignRedemption'
import type { CampaignChannel, CampaignDraft } from '../../types/campaign'

export const genericSaveMessage = 'Não foi possível registrar a campanha. Seus dados continuam nesta tela; tente novamente.'

export function partialSaveNote(step: string) {
  return `O rascunho já está na lista de campanhas, mas a gravação parou em "${step}" e não foi concluída. `
    + 'Seus dados continuam nesta tela: salve de novo para completar.'
}

export function partialSaveError(problem: Error, step: string): Error {
  const message = `${problem.message} ${partialSaveNote(step)}`
  return problem instanceof ApiProblemError ? new ApiProblemError(message, problem.codes) : new Error(message)
}

export const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export interface CampaignPersistInput {
  groupIds?: readonly string[]
  uniqueCustomers?: number
}

export function campaignPersistBlocker(draft: CampaignDraft, input: CampaignPersistInput = {}): string | null {
  if (draft.benefits.discountType === 'percentage' && draft.benefits.maximumDiscount?.trim()) {
    return 'A API ainda não permite teto de desconto percentual. Remova o teto para salvar na API ou mantenha o rascunho neste navegador.'
  }
  if (draft.benefits.generationMode === 'batch') {
    const groupIds = input.groupIds ?? []
    if (groupIds.length === 0) {
      return 'A API grava a campanha em lote só com grupos de clientes cadastrados. Selecione ao menos um grupo ou escolha a geração automática.'
    }
    const unique = input.uniqueCustomers ?? 0
    const perCustomer = Number(draft.benefits.quantityPerCustomer)
    const total = Number(draft.benefits.maxVouchers)
    const needed = unique * perCustomer
    if (!Number.isFinite(needed) || !Number.isFinite(total) || needed > total) {
      return `A união dos grupos precisa de ${needed} vouchers e o teto da campanha é ${total}. A API recusa o lote acima do teto.`
    }
  }
  if (draft.rules.restrictions.length > 1) {
    return 'A API permite apenas uma faixa de restrição de compra. Mantenha uma restrição para salvar na API ou mantenha o rascunho neste navegador.'
  }
  if (draft.benefits.addedBenefits.length > 0) {
    return 'A API grava um benefício por alvo. Remova os benefícios extras antes de salvar.'
  }
  return null
}

export function campaignPersistNotices(draft: CampaignDraft): string[] {
  const notices = [draft.benefits.generationMode === 'batch'
    ? 'Os vouchers são gerados no início da vigência. A validade em dias é o prazo de uso, igual para todos; o fim da campanha não encerra o voucher.'
    : 'Base de clientes e quantidade por concessão ficam só neste navegador.']
  return notices
}

export function benefitAmount(draft: CampaignDraft) {
  const raw = draft.benefits.discountType === 'percentage' ? draft.benefits.percentage : draft.benefits.fixedAmount
  return parseDiscount(raw)
}

export interface ProductTargetOption {
  value: string
  code?: string
}

export function campaignItemBody(draft: CampaignDraft, products: readonly ProductTargetOption[] = []) {
  const benefitType = draft.benefits.discountType === 'percentage' ? 'Percentage' : 'FixedAmount'
  const benefitValue = benefitAmount(draft)
  const shared = { benefitType, benefitValue, voucherLimit: null as null }
  if (draft.benefits.application === 'total') {
    return [{ targetType: 'All', categoryId: null, productId: null, ...shared }]
  }
  if (draft.benefits.targetType === 'category') {
    return draft.benefits.targetIds.map(id => ({
      targetType: 'Category',
      categoryId: id,
      productId: null,
      ...shared,
    }))
  }

  const codes = parseProductCodes(draft.benefits.productCodes)
  const keys = new Set(codes.map(code => code.toLowerCase()))
  const fromList = codes.map(productCode => ({
    targetType: 'Product' as const,
    categoryId: null,
    productCode,
    ...shared,
  }))
  const fromSelector = draft.benefits.targetIds.flatMap(id => {
    const option = products.find(product => product.value === id)
    const code = option?.code?.trim()
    if (code && keys.has(code.toLowerCase())) return []
    return [{ targetType: 'Product' as const, categoryId: null, productId: id, ...shared }]
  })
  return [...fromList, ...fromSelector]
}

export const apiChannels: Record<CampaignChannel, string> = { physical: 'Physical', virtual: 'Virtual' }

export function scopeBody(scope: CampaignDraft['scope'], stores: readonly CampaignStore[] = []) {
  if (scope.mode === 'network') {
    return [{ regionId: null, establishmentId: null, channels: scope.networkChannels.map(channel => apiChannels[channel]) }]
  }
  return scope.storeIds
    .map(id => ({
      regionId: null,
      establishmentId: id,
      channels: storeScopeChannels(stores.find(store => store.id === id), scope.storeChannels).map(channel => apiChannels[channel]),
    }))
    .filter(entry => entry.channels.length > 0)
}

export function redemptionTargetsBody(redemption: CampaignDraft['redemption']) {
  return [
    ...redemption.categoryIds.map(categoryId => ({ targetType: 'Category', categoryId, productId: null, productCode: null })),
    ...redemption.productIds.map(productId => ({ targetType: 'Product', categoryId: null, productId, productCode: null })),
  ]
}

export function redemptionWindowsBody(redemption: CampaignDraft['redemption']) {
  return redemption.windows.map(window => ({ daysOfWeek: sortWeekdays(window.days), start: window.start, end: window.end }))
}

export interface SaveCampaignContext {
  /** Lojas da rede, com os canais, para o corpo do escopo. */
  stores?: readonly CampaignStore[]
  /** Produtos ativos, com `code`, para unir seletor e lista no `PUT /items`. */
  products?: readonly ProductTargetOption[]
  /** Descrição gravada; a tela não a edita e a reenvia ao salvar uma campanha existente. */
  description?: string | null
  /** Grupos da campanha em lote. Geração automática envia lista vazia. */
  customerGroupIds?: readonly string[]
  uniqueCustomers?: number
}

export function optionalMoney(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return null
  const amount = parseDiscount(trimmed)
  return Number.isFinite(amount) ? amount : null
}
