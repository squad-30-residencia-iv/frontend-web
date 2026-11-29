export const campaignStatuses = [
  'active', 'scheduled', 'paused', 'ended', 'draft', 'pending', 'rejected', 'cancelled', 'soldOut',
] as const
export type CampaignStatus = typeof campaignStatuses[number]
export type CampaignRole = 'analyst' | 'manager'
export type CampaignAction = 'submit' | 'approve' | 'reject' | 'pause' | 'end'
export interface Campaign {
  id: string
  name: string
  start: string
  end: string
  scope: string
  vouchers: number
  usage: number
  status: CampaignStatus
  rejectionReason?: string
}
export const statusLabels: Record<CampaignStatus, string> = {
  active: 'Ativa', scheduled: 'Agendada', paused: 'Pausada', ended: 'Encerrada',
  draft: 'Rascunho', pending: 'Pendente de aprovação', rejected: 'Reprovada',
  cancelled: 'Cancelada', soldOut: 'Esgotada',
}

export interface CampaignBenefit {
  type: 'percentage' | 'fixed'
  value: string
  maximumDiscount?: string
}

export interface CampaignCondition {
  id: string
  type: 'purchase-total' | ''
  operator: 'gte' | ''
  value: string
}

export interface CampaignRestriction {
  id: string
  type: 'purchase-value' | ''
  minimum: string
  maximum: string
}

export type CampaignChannel = 'physical' | 'virtual'

/** Dia da semana como a API grava as janelas de resgate (GH-070). */
export type CampaignWeekday = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday'

/** Janela de resgate no fuso da rede. Fim antes do início = a janela vira a noite. */
export interface CampaignRedemptionWindow {
  id: string
  /** Dias em que a janela começa. */
  days: CampaignWeekday[]
  /** HH:mm */
  start: string
  /** HH:mm */
  end: string
}

export interface CampaignDraft {
  information: {
    name: string
    start: string
    end: string
    voucherModel: 'relative' | ''
    voucherDurationDays: string
    voucherCap: 'unlimited' | ''
  }
  benefits: {
    discountType: 'percentage' | 'fixed'
    percentage: string
    maximumDiscount?: string
    fixedAmount: string
    addedBenefits: CampaignBenefit[]
    application: 'total' | 'specific'
    targetType: 'category' | 'product'
    targetIds: string[]
    /** Lista colada no modo Produto (um código por linha; também aceita `,` e `;`). */
    productCodes: string
    maxVouchers: string
    generationMode: 'automatic' | 'batch'
    quantityPerGrant: string
    limitPerCustomer: string
    customerBase: string
    quantityPerCustomer: string
  }
  rules: {
    audience: 'all' | ''
    conditionMatch: 'all' | 'any'
    conditions: CampaignCondition[]
    restrictionMatch: 'all' | 'any'
    restrictions: CampaignRestriction[]
  }
  scope: {
    mode: 'network' | 'stores'
    networkChannels: CampaignChannel[]
    storeIds: string[]
    storeChannels: CampaignChannel[]
  }
  /** Como o cliente usa o voucher depois (US-034). Listas vazias = uso igual ao de hoje. */
  redemption: {
    /** Categorias de uso; vazio junto com produtos = os mesmos alvos da concessão. */
    categoryIds: string[]
    productIds: string[]
    /** Vazio = qualquer dia e horário. */
    windows: CampaignRedemptionWindow[]
  }
}
