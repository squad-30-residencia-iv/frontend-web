import axios from 'axios'
import { api } from '../api'
import { problemMessage, toProblemError } from '../problemDetails'
import { parseDiscount } from '../../data/campaignBenefits'
import { writeSavedCampaignId } from '../../data/campaignDraft'
import { fetchActiveCategories, fetchActiveProducts } from '../catalog'
import type { CampaignAction, CampaignStatus, CampaignDraft } from '../../types/campaign'
import type { CampaignDetails } from '../../types/campaignDetails'
import type { HomeOverview } from '../../types/home'
import { ApiCampaign, statusByApiName, readApiCampaign } from './model'
import { mapStatus, toHomeOverview } from './listPresentation'
import {
  genericSaveMessage,
  partialSaveError,
  campaignPersistBlocker,
  campaignPersistNotices,
  campaignItemBody,
  scopeBody,
  redemptionTargetsBody,
  redemptionWindowsBody,
  SaveCampaignContext,
  optionalMoney,
} from './persistRules'
import { ApiRedemptionTarget, readDetail } from './detailParser'
import { RedemptionTargetNames, toCampaignDetails } from './detailPresentation'
import { EditableCampaign, campaignToDraft } from './toDraft'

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

export const genericDecisionMessage = 'Não foi possível atualizar o status da campanha. Tente novamente.'

export function decisionError(error: unknown): Error {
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

export async function loadRedemptionTargetNames(targets: readonly ApiRedemptionTarget[]): Promise<RedemptionTargetNames | undefined> {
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

export interface DuplicateCampaignInput {
  name: string
  startsAt: string
  endsAt: string
}

export const genericDuplicateMessage = 'Não foi possível duplicar a campanha. Tente novamente.'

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
