import { isRecord } from '../../lib/guards'
import type { CampaignStatus } from '../../types/campaign'

export interface ApiCampaignItem {
  benefitType: string
  benefitValue: number
  categoryId: string | null
}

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

export const statusByApiName: Record<string, CampaignStatus> = {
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

export const amountFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })

export function readCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0
}

export function limitShare(issued: number, reserved: number, total: number | null): number {
  if (!total || total <= 0) return 0
  return Math.min(100, Math.round(((issued + reserved) / total) * 100))
}

export function readItem(value: unknown): ApiCampaignItem | null {
  if (!isRecord(value) || typeof value.benefitType !== 'string' || typeof value.benefitValue !== 'number') {
    return null
  }
  return {
    benefitType: value.benefitType,
    benefitValue: value.benefitValue,
    categoryId: typeof value.categoryId === 'string' ? value.categoryId : null,
  }
}

export function readScope(value: unknown): ApiCampaignScope | null {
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
