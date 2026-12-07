import { isCampaignGuid } from '../services/campaignId'
import { createFormSchema, formErrors } from '../schemas/validation'
import type { CampaignDraft } from '../types/campaign'
import { isCampaignBenefits, newCampaignBenefits, validateCampaignBenefits, type BenefitCatalog } from './campaignBenefits'
import { isCampaignRules, newCampaignRules, validateCampaignRules } from './campaignRules'
import { isCampaignScope, newCampaignScope, validateCampaignScope, type CampaignStore } from './campaignScope'
import { isCampaignRedemption, newCampaignRedemption, validateCampaignRedemption } from './campaignRedemption'

export const campaignDraftStorageKey = 'portal-campaigns:creation-draft:v1'
export const savedCampaignIdKey = 'portal-campaigns:creation-api-id:v1'

export function readSavedCampaignId(): string | null {
  try {
    const value = localStorage.getItem(savedCampaignIdKey)
    return value && isCampaignGuid(value) ? value : null
  } catch {
    return null
  }
}

export function writeSavedCampaignId(id: string) {
  localStorage.setItem(savedCampaignIdKey, id)
}

export function clearSavedCampaignId() {
  localStorage.removeItem(savedCampaignIdKey)
}

/** Valor de `datetime-local` no fuso do navegador, no minuto atual. */
export function localDateTimeValue(date = new Date()) {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export const initialCampaignDraft: CampaignDraft = {
  information: {
    name: '',
    start: '2026-12-01T08:00',
    end: '2026-12-31T23:59',
    voucherModel: 'relative',
    voucherDurationDays: '30',
    voucherCap: 'unlimited',
  },
  benefits: newCampaignBenefits(),
  rules: newCampaignRules(),
  scope: newCampaignScope(),
  redemption: newCampaignRedemption(),
}

function isCampaignDraft(value: unknown): value is Pick<CampaignDraft, 'information'> {
  if (!value || typeof value !== 'object' || !('information' in value)) return false
  const information = value.information
  return Boolean(information && typeof information === 'object'
    && 'name' in information && typeof information.name === 'string'
    && 'start' in information && typeof information.start === 'string'
    && 'end' in information && typeof information.end === 'string'
    && 'voucherModel' in information && (information.voucherModel === 'relative' || information.voucherModel === '')
    && 'voucherDurationDays' in information && typeof information.voucherDurationDays === 'string'
    && 'voucherCap' in information && (information.voucherCap === 'unlimited' || information.voucherCap === ''))
}

/** Formulário novo, sem o rascunho guardado no navegador. */
export function newCampaignDraft(): CampaignDraft {
  return {
    information: { ...initialCampaignDraft.information, start: localDateTimeValue(), end: '' },
    benefits: newCampaignBenefits(),
    rules: newCampaignRules(),
    scope: newCampaignScope(),
    redemption: newCampaignRedemption(),
  }
}

export function loadCampaignDraft(): CampaignDraft {
  try {
    const stored = localStorage.getItem(campaignDraftStorageKey)
    const value: unknown = stored ? JSON.parse(stored) : null
    if (isCampaignDraft(value)) {
      const benefits = 'benefits' in value && isCampaignBenefits(value.benefits)
        ? {
            ...value.benefits,
            productCodes: typeof value.benefits.productCodes === 'string' ? value.benefits.productCodes : '',
          }
        : newCampaignBenefits()
      const rules = 'rules' in value && isCampaignRules(value.rules) ? value.rules : newCampaignRules()
      const scope = 'scope' in value && isCampaignScope(value.scope) ? value.scope : newCampaignScope()
      // Rascunho anterior à US-034 não tem a etapa de uso: abre com as listas vazias.
      const redemption = 'redemption' in value && isCampaignRedemption(value.redemption) ? value.redemption : newCampaignRedemption()
      return { information: { ...value.information, voucherModel: 'relative', voucherCap: 'unlimited' }, benefits, rules, scope, redemption }
    }
  } catch {
    // Armazenamento indisponível ou rascunho inválido: iniciar um formulário novo.
  }
  return newCampaignDraft()
}

export type CampaignInformationErrors = Partial<Record<keyof CampaignDraft['information'], string>>

function isValidDateTime(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return false
  const [year, month, day, hours, minutes] = value.split(/[-T:]/).map(Number)
  const date = new Date(year, month - 1, day, hours, minutes)
  return date.getFullYear() === year && date.getMonth() === month - 1
    && date.getDate() === day && date.getHours() === hours && date.getMinutes() === minutes
}

export type CampaignInformationOptions = {
  /** Na criação, o início não pode ser anterior ao minuto atual. Na edição de rascunho gravado, a vigência já salva permanece. */
  requireFutureStart?: boolean
}

function collectCampaignInformationErrors(
  { information }: Pick<CampaignDraft, 'information'>,
  options: CampaignInformationOptions = {},
): CampaignInformationErrors {
  const errors: CampaignInformationErrors = {}
  if (!information.name.trim()) errors.name = 'Informe o nome da campanha.'
  if (!isValidDateTime(information.start)) errors.start = 'Informe uma data e hora de início válidas.'
  else if ((options.requireFutureStart ?? true) && information.start < localDateTimeValue()) {
    errors.start = 'O início da vigência não pode ser anterior ao momento atual.'
  }
  if (!isValidDateTime(information.end)) errors.end = 'Informe uma data e hora de fim válidas.'
  if (!errors.start && !errors.end && information.end <= information.start) errors.end = 'O fim da vigência deve ser posterior ao início.'
  if (!information.voucherModel) errors.voucherModel = 'Selecione o modelo de validade.'
  const days = Number(information.voucherDurationDays)
  if (!information.voucherDurationDays.trim() || !Number.isSafeInteger(days) || days <= 0) errors.voucherDurationDays = 'Informe uma quantidade inteira de dias maior que zero.'
  if (!information.voucherCap) errors.voucherCap = 'Selecione o teto máximo.'
  return errors
}

export interface DraftCatalog {
  categories?: BenefitCatalog['categories']
  products?: BenefitCatalog['products']
  stores?: readonly CampaignStore[]
}

export function validateCampaignDraft(
  draft: CampaignDraft,
  catalog: DraftCatalog = {},
  batchCustomerCount = 0,
  options: CampaignInformationOptions = {},
) {
  const information = validateCampaignInformation(draft, options)
  const benefits = catalog.categories && catalog.products
    ? validateCampaignBenefits(draft.benefits, { categories: catalog.categories, products: catalog.products }, batchCustomerCount)
    : validateCampaignBenefits(draft.benefits, undefined, batchCustomerCount)
  const rules = validateCampaignRules(draft.rules)
  const scope = catalog.stores ? validateCampaignScope(draft.scope, catalog.stores) : validateCampaignScope(draft.scope)
  const redemption = validateCampaignRedemption(draft.redemption)
  const stages = [
    { step: 1 as const, errors: information },
    { step: 2 as const, errors: benefits },
    { step: 3 as const, errors: rules },
    { step: 4 as const, errors: scope },
    { step: 5 as const, errors: redemption },
  ]
  const invalidStage = stages.find(stage => Object.keys(stage.errors).length > 0)

  return {
    information,
    benefits,
    rules,
    scope,
    redemption,
    firstInvalid: invalidStage
      ? { step: invalidStage.step, field: Object.keys(invalidStage.errors)[0] }
      : null,
  }
}

export const campaignInformationSchema = createFormSchema(
  (value: unknown): value is CampaignDraft['information'] => isCampaignDraft({ information: value }),
  information => collectCampaignInformationErrors({ information }),
)

export function validateCampaignInformation(value: Pick<CampaignDraft, 'information'>, options: CampaignInformationOptions = {}): CampaignInformationErrors {
  if (options.requireFutureStart === false) return collectCampaignInformationErrors(value, options)
  return formErrors(campaignInformationSchema, value.information)
}
