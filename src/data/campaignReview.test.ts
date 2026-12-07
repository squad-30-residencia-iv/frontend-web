import { describe, expect, it } from 'vitest'
import { initialCampaignDraft, validateCampaignDraft } from './campaignDraft'
import { getCampaignReviewSections } from './campaignReview'
import type { CampaignDraft } from '../types/campaign'
import { installCampaignTestClock } from '../test/campaignClock'

installCampaignTestClock()

function validDraft(): CampaignDraft {
  return {
    ...initialCampaignDraft,
    information: { ...initialCampaignDraft.information, name: 'Campanha real' },
    scope: { ...initialCampaignDraft.scope, mode: 'network', networkChannels: ['physical'] },
  }
}

describe('Apresentação da revisão', () => {
  it('resolve IDs e formata reais, percentuais, lojas, alvos e lote sem modificar o estado', () => {
    const draft = validDraft()
    draft.benefits = {
      ...draft.benefits,
      discountType: 'fixed', fixedAmount: '99,50', application: 'specific',
      targetIds: ['category-fashion', 'category-shoes'], generationMode: 'batch',
      quantityPerCustomer: '2', addedBenefits: [{ type: 'percentage', value: '15' }],
    }
    draft.scope = { ...draft.scope, mode: 'stores', storeIds: ['store-center'], storeChannels: ['virtual'] }
    const original = JSON.stringify(draft)
    const sections = getCampaignReviewSections(draft, undefined, 2, ['Grupo demonstrativo A'])
    const fields = sections.flatMap(section => section.fields)
    const valueFor = (label: string) => fields.find(field => field.label === label)?.value

    expect(valueFor('Valor')).toMatch(/R\$\s*99,50/)
    expect(valueFor('Produto ou categoria')).toBe('Moda, Calçados')
    expect(sections.map(section => section.title)).toEqual([
      'Informações',
      'Alvo e benefícios',
      'Regras e público',
      'Onde a campanha vale',
      'Uso do voucher',
    ])
    expect(valueFor('001 — Loja Centro')).toBe('Virtual')
    expect(valueFor('Total previsto')).toBe('4 vouchers')
    expect(valueFor('Grupos selecionados')).toBe('Grupo demonstrativo A')
    expect(valueFor('Clientes únicos')).toBe('2')
    expect(valueFor('Benefícios adicionados')).toBe('15%')
    expect(JSON.stringify(draft)).toBe(original)
  })

  it('lista códigos de produto e o nome do catálogo quando houver', () => {
    const draft = validDraft()
    draft.benefits = {
      ...draft.benefits,
      application: 'specific',
      targetType: 'product',
      targetIds: ['product-shirt'],
      productCodes: 'TEN-DEMO',
    }
    const value = getCampaignReviewSections(draft)
      .flatMap(section => section.fields)
      .find(field => field.label === 'Produto ou categoria')?.value
    expect(value).toMatch(/Camiseta demonstrativa/)
    expect(value).toMatch(/TEN-DEMO/)
  })

  it('apresenta vazios opcionais e ausência de condições sem valores técnicos', () => {
    const draft = validDraft()
    draft.rules = { ...draft.rules, conditions: [], restrictions: [] }
    const sections = getCampaignReviewSections(draft)
    const text = sections.flatMap(section => section.fields.map(field => field.value)).join(' ')
    expect(text).toContain('Nenhuma condição adicionada')
    expect(text).toContain('Nenhuma restrição adicionada')
    expect(text).not.toMatch(/undefined|null|\[\]|\btrue\b|\bfalse\b/)
  })
})

describe('Validação geral antes de revisar/salvar', () => {
  it('aprova um rascunho completo', () => {
    expect(validateCampaignDraft(validDraft()).firstInvalid).toBeNull()
  })

  it.each([1, 2, 3, 4])('identifica a primeira etapa inválida: %s', stage => {
    const draft = validDraft()
    if (stage === 1) draft.information = { ...draft.information, name: '' }
    if (stage === 2) draft.benefits = { ...draft.benefits, percentage: '' }
    if (stage === 3) draft.rules = { ...draft.rules, audience: '' }
    if (stage === 4) draft.scope = { ...draft.scope, networkChannels: [] }

    expect(validateCampaignDraft(draft).firstInvalid?.step).toBe(stage)
  })

  it('prioriza o primeiro erro quando múltiplas seções estão inválidas', () => {
    const draft = validDraft()
    draft.information = { ...draft.information, name: '' }
    draft.scope = { ...draft.scope, networkChannels: [] }
    const validation = validateCampaignDraft(draft)
    expect(validation.firstInvalid).toEqual({ step: 1, field: 'name' })
    expect(validation.scope.networkChannels).toBeDefined()
  })
})
