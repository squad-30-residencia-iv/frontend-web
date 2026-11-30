import { createFormSchema, formErrors } from '../schemas/validation'
import type { CampaignDraft, CampaignRedemptionWindow, CampaignWeekday } from '../types/campaign'

/** Limites do backend (GH-070): até 1.000 alvos e 14 janelas de resgate. */
export const maxRedemptionTargets = 1000
export const maxRedemptionWindows = 14

export const campaignWeekdays: readonly { value: CampaignWeekday; label: string; short: string }[] = [
  { value: 'Monday', label: 'Segunda', short: 'Seg' },
  { value: 'Tuesday', label: 'Terça', short: 'Ter' },
  { value: 'Wednesday', label: 'Quarta', short: 'Qua' },
  { value: 'Thursday', label: 'Quinta', short: 'Qui' },
  { value: 'Friday', label: 'Sexta', short: 'Sex' },
  { value: 'Saturday', label: 'Sábado', short: 'Sáb' },
  { value: 'Sunday', label: 'Domingo', short: 'Dom' },
]

const weekdayOrder = campaignWeekdays.map(day => day.value)

export const sameTargetsText = 'Mesmos produtos da concessão'
export const anyTimeText = 'Qualquer dia e horário'
export const overnightWarning = 'Esta janela passa da meia-noite e termina no dia seguinte.'

export function newCampaignRedemption(): CampaignDraft['redemption'] {
  return { categoryIds: [], productIds: [], windows: [] }
}

export function newRedemptionWindow(): CampaignRedemptionWindow {
  return { id: crypto.randomUUID(), days: [], start: '', end: '' }
}

export function isWeekday(value: unknown): value is CampaignWeekday {
  return typeof value === 'string' && (weekdayOrder as readonly string[]).includes(value)
}

/** Dias na ordem de segunda a domingo, sem repetição. */
export function sortWeekdays(days: readonly CampaignWeekday[]): CampaignWeekday[] {
  return weekdayOrder.filter(day => days.includes(day))
}

export function isValidTime(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

export function isOvernightWindow(window: Pick<CampaignRedemptionWindow, 'start' | 'end'>) {
  return isValidTime(window.start) && isValidTime(window.end) && window.end < window.start
}

export type RedemptionWindowField = 'days' | 'start' | 'end'

export function redemptionWindowFieldName(id: string, field: RedemptionWindowField) {
  return `redemption-window-${id}-${field}`
}

export type CampaignRedemptionErrors = Partial<Record<string, string>>

function collectCampaignRedemptionErrors(redemption: CampaignDraft['redemption']): CampaignRedemptionErrors {
  const errors: CampaignRedemptionErrors = {}
  if (redemption.categoryIds.length + redemption.productIds.length > maxRedemptionTargets) {
    errors.redemptionTargets = `Use no máximo ${maxRedemptionTargets.toLocaleString('pt-BR')} categorias e produtos de uso.`
  }
  if (redemption.windows.length > maxRedemptionWindows) {
    errors.redemptionWindows = `Use no máximo ${maxRedemptionWindows} janelas de horário.`
  }
  for (const window of redemption.windows) {
    if (window.days.length === 0) errors[redemptionWindowFieldName(window.id, 'days')] = 'Marque ao menos um dia.'
    if (!isValidTime(window.start)) errors[redemptionWindowFieldName(window.id, 'start')] = 'Informe o horário de início.'
    if (!isValidTime(window.end)) errors[redemptionWindowFieldName(window.id, 'end')] = 'Informe o horário de fim.'
  }
  return errors
}

function isRedemptionWindow(value: unknown): value is CampaignRedemptionWindow {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return typeof item.id === 'string' && /^[a-zA-Z0-9-]+$/.test(item.id)
    && Array.isArray(item.days) && item.days.every(isWeekday)
    && typeof item.start === 'string'
    && typeof item.end === 'string'
}

export function isCampaignRedemption(value: unknown): value is CampaignDraft['redemption'] {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return Array.isArray(item.categoryIds) && item.categoryIds.every(id => typeof id === 'string')
    && Array.isArray(item.productIds) && item.productIds.every(id => typeof id === 'string')
    && Array.isArray(item.windows) && item.windows.every(isRedemptionWindow)
    && new Set(item.windows.map(window => window.id)).size === item.windows.length
}

export const campaignRedemptionSchema = createFormSchema(isCampaignRedemption, collectCampaignRedemptionErrors)

export function validateCampaignRedemption(value: CampaignDraft['redemption']): CampaignRedemptionErrors {
  return formErrors(campaignRedemptionSchema, value)
}

function joinWithAnd(items: readonly string[]) {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`
}

/** "Segunda a sexta", "Sábado e domingo", "Todos os dias". */
export function formatWeekdays(days: readonly CampaignWeekday[]): string {
  const sorted = sortWeekdays(days)
  if (sorted.length === 0) return 'Nenhum dia'
  if (sorted.length === weekdayOrder.length) return 'Todos os dias'
  const labels = sorted.map(day => campaignWeekdays.find(item => item.value === day)?.label ?? day)
  const indexes = sorted.map(day => weekdayOrder.indexOf(day))
  const contiguous = indexes.every((index, position) => position === 0 || index === indexes[position - 1] + 1)
  const text = contiguous && sorted.length >= 3
    ? `${labels[0]} a ${labels[labels.length - 1].toLowerCase()}`
    : joinWithAnd(labels.map((label, index) => index === 0 ? label : label.toLowerCase()))
  return text
}

/** "Sábado e domingo, 08:00–12:00" ou "Sexta, 22:00–01:59 (vira a noite)". */
export function formatRedemptionWindow(window: Pick<CampaignRedemptionWindow, 'days' | 'start' | 'end'>): string {
  const hours = `${window.start || '--:--'}–${window.end || '--:--'}`
  return `${formatWeekdays(window.days)}, ${hours}${isOvernightWindow(window) ? ' (vira a noite)' : ''}`
}

export function formatRedemptionWindows(windows: readonly Pick<CampaignRedemptionWindow, 'days' | 'start' | 'end'>[]): string {
  return windows.length ? windows.map(formatRedemptionWindow).join('; ') : anyTimeText
}

/** "Categorias: Mochilas · Produtos: 001 — Caneta" ou o texto do padrão. */
export function formatRedemptionTargets(categoryNames: readonly string[], productNames: readonly string[]): string {
  const parts = [
    categoryNames.length ? `${categoryNames.length > 1 ? 'Categorias' : 'Categoria'}: ${categoryNames.join(', ')}` : '',
    productNames.length ? `${productNames.length > 1 ? 'Produtos' : 'Produto'}: ${productNames.join(', ')}` : '',
  ].filter(Boolean)
  return parts.length ? parts.join(' · ') : sameTargetsText
}
