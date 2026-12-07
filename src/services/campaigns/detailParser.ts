import { isRecord } from '../../lib/guards'
import { isWeekday, sortWeekdays } from '../../data/campaignRedemption'
import type { CampaignRedemptionWindow } from '../../types/campaign'
import { ApiCampaignItem, ApiCampaign, readItem, readApiCampaign } from './model'

export interface ApiValidity {
  type: string
  amount: number | null
  unit: string | null
  validUntil: string | null
  cap: string | null
}

export interface ApiCondition {
  type: string
  minAmount: number | null
  minQuantity: number | null
  categoryId: string | null
  productId: string | null
}

export interface ApiDetailItem extends ApiCampaignItem {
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

export interface ApiCampaignDetail extends ApiCampaign {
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

export function readNumber(value: unknown): number | null {
  return typeof value === 'number' ? value : null
}

export function readDetail(value: unknown): ApiCampaignDetail {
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
