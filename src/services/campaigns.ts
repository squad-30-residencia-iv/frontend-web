import axios from 'axios'
import { api } from './api'
import { ApiProblemError, problemMessage, toProblemError } from './problemDetails'
import { newCampaignBenefits, parseDiscount, parseProductCodes } from '../data/campaignBenefits'
import { writeSavedCampaignId } from '../data/campaignDraft'
import { newCampaignRules } from '../data/campaignRules'
import { newCampaignScope, storeScopeChannels, regionLabel, type CampaignScopeLine, type CampaignStore } from '../data/campaignScope'
import {
  formatRedemptionTargets,
  formatRedemptionWindows,
  isValidTime,
  isWeekday,
  newCampaignRedemption,
  sortWeekdays,
} from '../data/campaignRedemption'
import { fetchActiveCategories, fetchActiveProducts } from './catalog'
import type { Campaign, CampaignAction, CampaignChannel, CampaignStatus, CampaignDraft, CampaignRedemptionWindow } from '../types/campaign'
import type { CampaignDetails, CampaignInfoSection } from '../types/campaignDetails'
import type { FeaturedCampaign, HomeCampaign, HomeOverview } from '../types/home'

export interface ApiCampaignItem {
  benefitType: string
  benefitValue: number
  categoryId: string | null
}

/** Local do escopo (US-02.3): região ou loja; as duas nulas = rede inteira. */
export interface ApiCampaignScope {
  regionId: string | null
  establishmentId: string | null
  name: string | null
  code: string | null
  channels: string[]
}

export interface ApiCustomerGroupLink {
  groupId: string
  name: string
}

export interface ApiCampaign {
  id: string
  networkId: string | null
  name: string
  description: string | null
  startsAt: string
  endsAt: string
  status: string
  totalVoucherLimit: number | null
  issuedVouchers: number
  reservedVouchers: number
  redeemedVouchers: number
  expiredVouchers: number
  items: ApiCampaignItem[]
  rejectionReason?: string | null
  scopes?: ApiCampaignScope[]
  customerGroups?: ApiCustomerGroupLink[]
  uniqueCustomerCount?: number
}

const statusByApiName: Record<string, CampaignStatus> = {
  Draft: 'draft',
  PendingApproval: 'pending',
  Scheduled: 'scheduled',
  Active: 'active',
  Paused: 'paused',
  Ended: 'ended',
  Cancelled: 'cancelled',
  SoldOut: 'soldOut',
  Rejected: 'rejected',
}

const amountFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })

function readCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0
}

/** Parcela do limite já confirmada ou reservada. Sem limite, fica em zero. */
export function limitShare(issued: number, reserved: number, total: number | null): number {
  if (!total || total <= 0) return 0
  return Math.min(100, Math.round(((issued + reserved) / total) * 100))
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readItem(value: unknown): ApiCampaignItem | null {
  if (!isRecord(value) || typeof value.benefitType !== 'string' || typeof value.benefitValue !== 'number') {
    return null
  }
  return {
    benefitType: value.benefitType,
    benefitValue: value.benefitValue,
    categoryId: typeof value.categoryId === 'string' ? value.categoryId : null,
  }
}

function readScope(value: unknown): ApiCampaignScope | null {
  if (!isRecord(value) || !Array.isArray(value.channels)) return null
  const text = (field: unknown) => typeof field === 'string' ? field : null
  return {
    regionId: text(value.regionId),
    establishmentId: text(value.establishmentId),
    name: text(value.name),
    code: text(value.code),
    channels: value.channels.filter((channel): channel is string => typeof channel === 'string'),
  }
}

export function readApiCampaign(value: unknown): ApiCampaign {
  if (
    !isRecord(value)
    || typeof value.id !== 'string'
    || typeof value.name !== 'string'
    || typeof value.startsAt !== 'string'
    || typeof value.endsAt !== 'string'
    || typeof value.status !== 'string'
    || !Object.hasOwn(statusByApiName, value.status)
    || !Array.isArray(value.items)
  ) {
    throw new Error('Resposta inesperada do servidor.')
  }

  return {
    id: value.id,
    networkId: typeof value.networkId === 'string' ? value.networkId : null,
    name: value.name,
    description: typeof value.description === 'string' ? value.description : null,
    startsAt: value.startsAt,
    endsAt: value.endsAt,
    status: value.status,
    totalVoucherLimit: typeof value.totalVoucherLimit === 'number' ? value.totalVoucherLimit : null,
    issuedVouchers: readCount(value.issuedVouchers),
    reservedVouchers: readCount(value.reservedVouchers),
    redeemedVouchers: readCount(value.redeemedVouchers),
    expiredVouchers: readCount(value.expiredVouchers),
    items: value.items.map(readItem).filter((item): item is ApiCampaignItem => item !== null),
    scopes: Array.isArray(value.scopes)
      ? value.scopes.map(readScope).filter((scope): scope is ApiCampaignScope => scope !== null)
      : [],
    customerGroups: Array.isArray(value.customerGroups)
      ? value.customerGroups.flatMap(item => {
          if (!isRecord(item) || typeof item.groupId !== 'string' || typeof item.name !== 'string') return []
          return [{ groupId: item.groupId, name: item.name }]
        })
      : [],
    uniqueCustomerCount: readCount(value.uniqueCustomerCount),
  }
}

const channelLabels: Record<string, string> = { Physical: 'Físico', Virtual: 'Virtual' }

function scopeLocationLabel(scope: ApiCampaignScope): string {
  if (!scope.regionId && !scope.establishmentId) return 'Toda a rede'
  if (scope.establishmentId) return scope.code ? `${scope.code} — ${scope.name ?? 'Loja'}` : scope.name ?? 'Loja'
  return scope.name ?? 'Região'
}

/** Coluna "Escopo" da listagem: rede, o único local ou a quantidade de locais. */
export function scopeSummary(scopes: readonly ApiCampaignScope[] | undefined): string {
  if (!scopes?.length) return 'Não definido'
  if (scopes.some(scope => !scope.regionId && !scope.establishmentId)) return 'Rede'
  if (scopes.length === 1) return scopeLocationLabel(scopes[0])
  return `${scopes.length} locais`
}

function businessDate(value: string): string {
  return value.slice(0, 10)
}

function mapStatus(status: string): CampaignStatus {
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

/** Lista da rede. Sem rede, devolve vazio e não chama a API. */
export async function fetchNetworkCampaigns(networkId: string | null, signal?: AbortSignal): Promise<ApiCampaign[]> {
  if (!networkId) return []

  const { data } = await api.get<unknown>('/api/v1/campaigns', { params: { networkId }, signal, timeout: 15000 })
  if (!Array.isArray(data)) throw new Error('Resposta inesperada do servidor.')
  return data.map(readApiCampaign)
}

export interface CampaignListQuery {
  status?: CampaignStatus | 'all'
  page: number
  pageSize: number
}

export interface CampaignPage {
  items: ApiCampaign[]
  /** null indica backend antigo ou cabeçalho não exposto pelo CORS. */
  total: number | null
}

/** Paginação opcional confirmada no contrato GH-071; não envia campos apenas locais. */
export async function fetchCampaignPage(networkId: string, query: CampaignListQuery, signal?: AbortSignal): Promise<CampaignPage> {
  if (!Number.isInteger(query.page) || query.page < 1 || !Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 100) {
    throw new Error('Paginação inválida.')
  }
  const apiStatus = Object.entries(statusByApiName).find(([, status]) => status === query.status)?.[0]
  if (query.status && query.status !== 'all' && !apiStatus) throw new Error('Status inválido.')
  if (!networkId) throw new Error('A rede é obrigatória.')
  const params = { networkId, page: query.page, pageSize: query.pageSize, ...(apiStatus ? { status: apiStatus } : {}) }
  const { data, headers } = await api.get<unknown>('/api/v1/campaigns', { params, signal, timeout: 15000 })
  if (!Array.isArray(data)) throw new Error('Resposta inesperada do servidor.')
  const rawTotal = headers['x-total-count']
  const total = rawTotal === undefined || rawTotal === null || rawTotal === '' ? null : Number(rawTotal)
  if (total !== null && (!Number.isSafeInteger(total) || total < 0)) throw new Error('Total de campanhas inválido.')
  return { items: data.map(readApiCampaign), total }
}

export async function loadHomeFromSession(networkId: string | null): Promise<HomeOverview> {
  return toHomeOverview(await fetchNetworkCampaigns(networkId))
}

const guidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const genericSaveMessage = 'Não foi possível registrar a campanha. Seus dados continuam nesta tela; tente novamente.'

/** Complemento da mensagem quando a campanha já existe na API e a gravação parou numa etapa (US-041, F-07). */
export function partialSaveNote(step: string) {
  return `O rascunho já está na lista de campanhas, mas a gravação parou em "${step}" e não foi concluída. `
    + 'Seus dados continuam nesta tela: salve de novo para completar.'
}

function partialSaveError(problem: Error, step: string): Error {
  const message = `${problem.message} ${partialSaveNote(step)}`
  return problem instanceof ApiProblemError ? new ApiProblemError(message, problem.codes) : new Error(message)
}
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function isCampaignGuid(value: string) {
  return guidPattern.test(value)
}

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

function benefitAmount(draft: CampaignDraft) {
  const raw = draft.benefits.discountType === 'percentage' ? draft.benefits.percentage : draft.benefits.fixedAmount
  return parseDiscount(raw)
}

export interface ProductTargetOption {
  value: string
  code?: string
}

/** Corpo de `PUT /items`: Product do seletor usa `productId`; da lista, só `productCode`. */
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

const apiChannels: Record<CampaignChannel, string> = { physical: 'Physical', virtual: 'Virtual' }

/** Rede inteira com os canais dela, ou cada loja com os canais escolhidos que ela opera (PR-11). */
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

/** Corpo do `PUT /redemption-targets`: categorias e produtos de uso, por id. */
export function redemptionTargetsBody(redemption: CampaignDraft['redemption']) {
  return [
    ...redemption.categoryIds.map(categoryId => ({ targetType: 'Category', categoryId, productId: null, productCode: null })),
    ...redemption.productIds.map(productId => ({ targetType: 'Product', categoryId: null, productId, productCode: null })),
  ]
}

/** Corpo do `PUT /redemption-windows`: dias de segunda a domingo e horas HH:mm, como a API grava. */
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

function optionalMoney(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return null
  const amount = parseDiscount(trimmed)
  return Number.isFinite(amount) ? amount : null
}

/**
 * Grava o rascunho. Sem id, cria a campanha; com id (rascunho reaberto ou nova tentativa),
 * grava nome e vigência no PUT da campanha e repete os demais PUT.
 */
export async function saveCampaignDraft(
  networkId: string,
  draft: CampaignDraft,
  existingId: string | null,
  context: SaveCampaignContext = {},
) {
  const groupIds = draft.benefits.generationMode === 'batch' ? (context.customerGroupIds ?? []) : []
  const blocker = campaignPersistBlocker(draft, { groupIds, uniqueCustomers: context.uniqueCustomers })
  if (blocker) throw new Error(blocker)

  let id = existingId
  // A gravação é uma sequência de chamadas, sem endpoint único (US-041, F-07): se uma falha depois de a campanha existir,
  // a mensagem diz em que etapa do assistente parou e que salvar de novo completa (o id já fica guardado).
  let campaignExists = Boolean(existingId)
  let step = 'Informações'
  try {
    const details = {
      name: draft.information.name.trim(),
      description: context.description ?? null,
      startsAt: draft.information.start,
      endsAt: draft.information.end,
    }
    if (!id) {
      const { data } = await api.post<unknown>('/api/v1/campaigns', { networkId, ...details })
      id = readApiCampaign(data).id
      writeSavedCampaignId(id)
      campaignExists = true
    } else {
      await api.put(`/api/v1/campaigns/${encodeURIComponent(id)}`, details)
    }

    const perCustomer = draft.benefits.generationMode === 'batch'
      ? Number(draft.benefits.quantityPerCustomer)
      : Number(draft.benefits.limitPerCustomer)
    const firstRestriction = draft.rules.restrictions[0]
    step = 'Alvos e benefícios'
    await api.put(`/api/v1/campaigns/${encodeURIComponent(id)}/items`, { items: campaignItemBody(draft, context.products) })
    await api.put(`/api/v1/campaigns/${encodeURIComponent(id)}/quantities`, {
      totalVoucherLimit: Number(draft.benefits.maxVouchers),
      perCustomerVoucherLimit: perCustomer,
    })
    await api.put(`/api/v1/campaigns/${encodeURIComponent(id)}/customer-groups`, { groupIds: [...groupIds] })
    step = 'Regras e público'
    await api.put(`/api/v1/campaigns/${encodeURIComponent(id)}/audience`, { audienceType: 'AllCustomers' })
    step = 'Informações'
    await api.put(`/api/v1/campaigns/${encodeURIComponent(id)}/voucher-validity`, {
      type: 'Relative',
      amount: Number(draft.information.voucherDurationDays),
      unit: 'Days',
      cap: null,
      validUntil: null,
    })
    step = 'Regras e público'
    await api.put(`/api/v1/campaigns/${encodeURIComponent(id)}/usage-restrictions`, {
      minPurchaseAmount: firstRestriction ? optionalMoney(firstRestriction.minimum) : null,
      maxPurchaseAmount: firstRestriction ? optionalMoney(firstRestriction.maximum) : null,
      maxUsesPerVoucher: 1,
    })
    // Uso do voucher (US-034, GH-070): listas vazias = mesmo alvo da concessão e qualquer horário.
    step = 'Uso do voucher'
    await api.put(`/api/v1/campaigns/${encodeURIComponent(id)}/redemption-targets`, { targets: redemptionTargetsBody(draft.redemption) })
    await api.put(`/api/v1/campaigns/${encodeURIComponent(id)}/redemption-windows`, { windows: redemptionWindowsBody(draft.redemption) })
    step = 'Regras e público'
    await api.put(`/api/v1/campaigns/${encodeURIComponent(id)}/conditions`, {
      allowUseInSamePurchase: false,
      conditions: draft.rules.conditions
        .filter(condition => condition.type === 'purchase-total')
        .map(condition => ({
          type: 'PurchaseTotal',
          minAmount: parseDiscount(condition.value),
          minQuantity: null,
          categoryId: null,
          productId: null,
        })),
    })
    step = 'Onde vale'
    await api.put(`/api/v1/campaigns/${encodeURIComponent(id)}/scopes`, { scopes: scopeBody(draft.scope, context.stores) })
  } catch (error) {
    const problem = toProblemError(error, genericSaveMessage)
    throw campaignExists ? partialSaveError(problem, step) : problem
  }

  return { id, notices: campaignPersistNotices(draft) }
}

interface ApiValidity {
  type: string
  amount: number | null
  unit: string | null
  validUntil: string | null
  cap: string | null
}

interface ApiCondition {
  type: string
  minAmount: number | null
  minQuantity: number | null
  categoryId: string | null
  productId: string | null
}

interface ApiDetailItem extends ApiCampaignItem {
  targetType: string
  productId: string | null
  productCode: string | null
}

export interface ApiRedemptionTarget {
  targetType: string
  categoryId: string | null
  productId: string | null
  productCode: string | null
}

export type ApiRedemptionWindow = Pick<CampaignRedemptionWindow, 'days' | 'start' | 'end'>

interface ApiCampaignDetail extends ApiCampaign {
  perCustomerVoucherLimit: number | null
  audienceType: string | null
  voucherValidity: ApiValidity | null
  minPurchaseAmount: number | null
  maxPurchaseAmount: number | null
  maxUsesPerVoucher: number | null
  conditions: ApiCondition[]
  detailItems: ApiDetailItem[]
  rejectionReason: string | null
  redemptionTargets: ApiRedemptionTarget[]
  redemptionWindows: ApiRedemptionWindow[]
}

function readNumber(value: unknown): number | null {
  return typeof value === 'number' ? value : null
}

function readDetail(value: unknown): ApiCampaignDetail {
  const campaign = readApiCampaign(value)
  const record = isRecord(value) ? value : {}
  const validity = isRecord(record.voucherValidity) && typeof record.voucherValidity.type === 'string'
    ? {
        type: record.voucherValidity.type,
        amount: readNumber(record.voucherValidity.amount),
        unit: typeof record.voucherValidity.unit === 'string' ? record.voucherValidity.unit : null,
        validUntil: typeof record.voucherValidity.validUntil === 'string' ? record.voucherValidity.validUntil : null,
        cap: typeof record.voucherValidity.cap === 'string' ? record.voucherValidity.cap : null,
      }
    : null
  const conditions = Array.isArray(record.conditions) ? record.conditions.flatMap(item => {
    if (!isRecord(item) || typeof item.type !== 'string') return []
    return [{
      type: item.type,
      minAmount: readNumber(item.minAmount),
      minQuantity: readNumber(item.minQuantity),
      categoryId: typeof item.categoryId === 'string' ? item.categoryId : null,
      productId: typeof item.productId === 'string' ? item.productId : null,
    }]
  }) : []
  const detailItems = Array.isArray(record.items) ? record.items.flatMap(item => {
    const base = readItem(item)
    if (!base || !isRecord(item)) return []
    return [{
      ...base,
      targetType: typeof item.targetType === 'string' ? item.targetType : 'All',
      productId: typeof item.productId === 'string' ? item.productId : null,
      productCode: typeof item.productCode === 'string' ? item.productCode : null,
    }]
  }) : []

  const redemptionTargets = Array.isArray(record.redemptionTargets) ? record.redemptionTargets.flatMap(item => {
    if (!isRecord(item) || (item.targetType !== 'Category' && item.targetType !== 'Product')) return []
    return [{
      targetType: item.targetType,
      categoryId: typeof item.categoryId === 'string' ? item.categoryId : null,
      productId: typeof item.productId === 'string' ? item.productId : null,
      productCode: typeof item.productCode === 'string' ? item.productCode : null,
    }]
  }) : []
  const redemptionWindows = Array.isArray(record.redemptionWindows) ? record.redemptionWindows.flatMap(item => {
    if (!isRecord(item) || !Array.isArray(item.daysOfWeek) || typeof item.start !== 'string' || typeof item.end !== 'string') return []
    return [{ days: sortWeekdays(item.daysOfWeek.filter(isWeekday)), start: item.start.slice(0, 5), end: item.end.slice(0, 5) }]
  }) : []

  return {
    ...campaign,
    redemptionTargets,
    redemptionWindows,
    perCustomerVoucherLimit: readNumber(record.perCustomerVoucherLimit),
    audienceType: typeof record.audienceType === 'string' ? record.audienceType : null,
    voucherValidity: validity,
    minPurchaseAmount: readNumber(record.minPurchaseAmount),
    maxPurchaseAmount: readNumber(record.maxPurchaseAmount),
    maxUsesPerVoucher: readNumber(record.maxUsesPerVoucher),
    conditions,
    detailItems,
    rejectionReason: typeof record.rejectionReason === 'string' && record.rejectionReason.trim() ? record.rejectionReason.trim() : null,
  }
}

function moneyOrNone(value: number | null) {
  return value === null ? 'sem limite' : money.format(value)
}

function validityText(validity: ApiValidity | null): CampaignDetails['voucherValidity'] {
  if (!validity) return { model: 'Não definida', label: 'A validade ainda não foi gravada', note: '' }
  if (validity.type === 'FixedDate') {
    return { model: 'Data fixa', label: validity.validUntil?.slice(0, 16).replace('T', ' ') ?? 'Não informada', note: '' }
  }
  const unit = validity.unit === 'Hours' ? 'horas' : 'dias'
  const cap = validity.cap ? `Teto em ${validity.cap.slice(0, 16).replace('T', ' ')}` : 'Sem teto'
  return { model: 'Prazo relativo', label: `${validity.amount ?? 0} ${unit} após a emissão`, note: cap }
}

function conditionText(condition: ApiCondition) {
  if (condition.type === 'PurchaseTotal') return `Compra mínima de ${moneyOrNone(condition.minAmount)}`
  if (condition.type === 'ItemQuantity') return `Quantidade mínima de ${condition.minQuantity ?? 0}`
  if (condition.type === 'Category') return 'Categoria específica'
  if (condition.type === 'Product') return 'Produto específico'
  return condition.type
}

/** Uma linha por local gravado, com os canais daquele local (US-033). */
export function apiScopeLines(scopes: readonly ApiCampaignScope[] | undefined): CampaignScopeLine[] {
  if (!scopes?.length) return [{ location: 'Locais', channels: 'Não definidos' }]
  return scopes.map(scope => {
    const location = scope.establishmentId || !scope.regionId ? scopeLocationLabel(scope) : (scope.name ? regionLabel(scope.name) : 'Região')
    const channels = ['Physical', 'Virtual'].filter(channel => scope.channels.includes(channel))
    return { location, channels: channels.map(channel => channelLabels[channel]).join(' e ') || 'Nenhum canal' }
  })
}

/** Nomes do catálogo ativo para mostrar os alvos de resgate no detalhe. */
export interface RedemptionTargetNames {
  categories: ReadonlyMap<string, string>
  products: ReadonlyMap<string, string>
}

function redemptionTargetsText(targets: readonly ApiRedemptionTarget[], names?: RedemptionTargetNames) {
  const missing = 'item não encontrado no catálogo'
  const categories = targets.filter(target => target.targetType === 'Category')
    .map(target => (target.categoryId && names?.categories.get(target.categoryId)) || missing)
  const products = targets.filter(target => target.targetType === 'Product')
    .map(target => (target.productId && names?.products.get(target.productId))
      || (target.productCode ? `código ${target.productCode}` : missing))
  return formatRedemptionTargets(categories, products)
}

function detailSections(campaign: ApiCampaignDetail, names?: RedemptionTargetNames): CampaignInfoSection[] {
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

const genericDecisionMessage = 'Não foi possível atualizar o status da campanha. Tente novamente.'

function decisionError(error: unknown): Error {
  if (!axios.isAxiosError(error)) return new Error(genericDecisionMessage)
  return new Error(problemMessage(error.response?.data, genericDecisionMessage))
}

export async function decideCampaign(id: string, action: CampaignAction, reason?: string): Promise<CampaignDetails> {
  try {
    const body = action === 'reject' ? { reason: reason?.trim() ? reason.trim() : null } : undefined
    const { data } = await api.post<unknown>(`/api/v1/campaigns/${encodeURIComponent(id)}/${action}`, body)
    return toCampaignDetails(data)
  } catch (error) {
    throw decisionError(error)
  }
}

/** Busca o catálogo ativo só quando a campanha tem alvo de resgate; falha = detalhe sem os nomes. */
async function loadRedemptionTargetNames(targets: readonly ApiRedemptionTarget[]): Promise<RedemptionTargetNames | undefined> {
  if (!targets.length) return undefined
  const [categories, products] = await Promise.all([
    targets.some(target => target.targetType === 'Category') ? fetchActiveCategories().catch(() => []) : Promise.resolve([]),
    targets.some(target => target.targetType === 'Product') ? fetchActiveProducts().catch(() => []) : Promise.resolve([]),
  ])
  return {
    categories: new Map(categories.map(option => [option.value, option.label])),
    products: new Map(products.map(option => [option.value, option.label])),
  }
}

export async function fetchCampaignDetails(id: string): Promise<CampaignDetails | null> {
  try {
    const { data } = await api.get<unknown>(`/api/v1/campaigns/${encodeURIComponent(id)}`)
    const campaign = readDetail(data)
    const names = await loadRedemptionTargetNames(campaign.redemptionTargets)
    if (!campaign.networkId) return toCampaignDetails(data, [], names)
    const { data: voucherRows } = await api.get<Array<{
      code: string
      customerDocumentMasked: string
      issuedAt: string
      validUntil: string
      usesCount: number
      maxUses: number
      status: string
    }>>('/api/v1/vouchers', { params: { networkId: campaign.networkId, campaignId: id } }).catch(() => ({ data: [] as const }))

    const statusMap: Record<string, CampaignDetails['recentVouchers'][number]['status']> = {
      Available: 'available',
      Redeemed: 'used',
      Expired: 'expired',
      Provisional: 'available',
    }
    const recentVouchers = (Array.isArray(voucherRows) ? voucherRows : [])
      .filter(row => row.status !== 'Discarded' && row.status !== 'Cancelled')
      .slice(0, 7)
      .map(row => ({
        code: row.code,
        customerMask: row.customerDocumentMasked,
        issuedAt: row.issuedAt,
        expiresAt: row.validUntil,
        uses: row.usesCount,
        maxUses: row.maxUses,
        status: statusMap[row.status] ?? 'available',
      }))

    return toCampaignDetails(data, recentVouchers, names)
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) return null
    throw error
  }
}

// ---- Reabrir o rascunho (US-021) ----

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

const moneyText = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false })
const amountText = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2, useGrouping: false })

function draftChannels(channels: readonly string[]): CampaignChannel[] {
  return (['physical', 'virtual'] as const).filter(channel => channels.includes(apiChannels[channel]))
}

function draftBenefits(campaign: ApiCampaignDetail, notices: string[]): CampaignDraft['benefits'] {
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

function draftRules(campaign: ApiCampaignDetail, notices: string[]): CampaignDraft['rules'] {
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

function draftScope(scopes: readonly ApiCampaignScope[], notices: string[]): CampaignDraft['scope'] {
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

function draftRedemption(campaign: ApiCampaignDetail, notices: string[]): CampaignDraft['redemption'] {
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

/** Campanha da API no formato do assistente, com o aviso do que a tela não representa. */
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

/** Campanha da API para o assistente; null quando não existe. */
export async function fetchEditableCampaign(id: string): Promise<EditableCampaign | null> {
  try {
    const { data } = await api.get<unknown>(`/api/v1/campaigns/${encodeURIComponent(id)}`)
    const campaign = readApiCampaign(data)
    return {
      id: campaign.id,
      name: campaign.name,
      status: mapStatus(campaign.status),
      description: campaign.description,
      ...campaignToDraft(data),
    }
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) return null
    throw error
  }
}

// ---- Duplicar (US-01.10, D6) ----

export interface DuplicateCampaignInput {
  name: string
  startsAt: string
  endsAt: string
}

const genericDuplicateMessage = 'Não foi possível duplicar a campanha. Tente novamente.'

/** Cria outra campanha em rascunho com a configuração desta e devolve o id da cópia. */
export async function duplicateCampaign(id: string, input: DuplicateCampaignInput): Promise<string> {
  try {
    const { data } = await api.post<unknown>(`/api/v1/campaigns/${encodeURIComponent(id)}/duplicate`, {
      name: input.name.trim() || null,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
    })
    return readApiCampaign(data).id
  } catch (error) {
    if (!axios.isAxiosError(error)) throw new Error(genericDuplicateMessage)
    throw new Error(problemMessage(error.response?.data, genericDuplicateMessage))
  }
}
