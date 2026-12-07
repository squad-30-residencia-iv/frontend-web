import { describe, expect, it } from 'vitest'
import {
  formatRedemptionTargets,
  formatRedemptionWindow,
  formatRedemptionWindows,
  formatWeekdays,
  isCampaignRedemption,
  isOvernightWindow,
  maxRedemptionWindows,
  newCampaignRedemption,
  redemptionWindowFieldName,
  validateCampaignRedemption,
} from './campaignRedemption'
import { campaignDraftStorageKey, initialCampaignDraft, loadCampaignDraft } from './campaignDraft'

describe('uso do voucher (US-034)', () => {
  it('escreve os dias em texto humano', () => {
    expect(formatWeekdays(['Sunday', 'Saturday'])).toBe('Sábado e domingo')
    expect(formatWeekdays(['Friday', 'Monday', 'Wednesday', 'Tuesday', 'Thursday'])).toBe('Segunda a sexta')
    expect(formatWeekdays(['Monday', 'Wednesday', 'Friday'])).toBe('Segunda, quarta e sexta')
    expect(formatWeekdays(['Friday'])).toBe('Sexta')
    expect(formatWeekdays(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'])).toBe('Todos os dias')
  })

  it('marca a janela que vira a noite sem recusá-la', () => {
    const overnight = { id: 'w1', days: ['Friday' as const], start: '22:00', end: '01:59' }

    expect(isOvernightWindow(overnight)).toBe(true)
    expect(isOvernightWindow({ start: '08:00', end: '12:00' })).toBe(false)
    expect(isOvernightWindow({ start: '10:00', end: '10:00' })).toBe(false)
    expect(formatRedemptionWindow(overnight)).toBe('Sexta, 22:00–01:59 (vira a noite)')
    expect(validateCampaignRedemption({ ...newCampaignRedemption(), windows: [overnight] })).toEqual({})
  })

  it('listas vazias usam o texto do padrão', () => {
    expect(formatRedemptionWindows([])).toBe('Qualquer dia e horário')
    expect(formatRedemptionTargets([], [])).toBe('Mesmos produtos da concessão')
    expect(formatRedemptionTargets(['Mochilas'], [])).toBe('Categoria: Mochilas')
    expect(formatRedemptionTargets(['Mochilas', 'Cadernos'], ['001 — Caneta'])).toBe('Categorias: Mochilas, Cadernos · Produto: 001 — Caneta')
    expect(formatRedemptionWindows([
      { days: ['Saturday', 'Sunday'], start: '08:00', end: '12:00' },
      { days: ['Friday'], start: '22:00', end: '01:59' },
    ])).toBe('Sábado e domingo, 08:00–12:00; Sexta, 22:00–01:59 (vira a noite)')
  })

  it('exige dia e horas válidas em cada janela e respeita o limite de 14', () => {
    const errors = validateCampaignRedemption({ ...newCampaignRedemption(), windows: [{ id: 'w1', days: [], start: '', end: '25:00' }] })
    expect(errors).toEqual({
      [redemptionWindowFieldName('w1', 'days')]: 'Marque ao menos um dia.',
      [redemptionWindowFieldName('w1', 'start')]: 'Informe o horário de início.',
      [redemptionWindowFieldName('w1', 'end')]: 'Informe o horário de fim.',
    })

    const many = Array.from({ length: maxRedemptionWindows + 1 }, (_, index) => ({ id: `w${index}`, days: ['Monday' as const], start: '08:00', end: '09:00' }))
    expect(validateCampaignRedemption({ ...newCampaignRedemption(), windows: many }).redemptionWindows).toBe('Use no máximo 14 janelas de horário.')
    expect(validateCampaignRedemption(newCampaignRedemption())).toEqual({})
  })

  it('recusa estrutura inválida e abre rascunho antigo sem a etapa com as listas vazias', () => {
    expect(isCampaignRedemption({ categoryIds: [], productIds: [], windows: [{ id: 'w1', days: ['Funday'], start: '', end: '' }] })).toBe(false)
    const { redemption: _ignored, ...oldDraft } = { ...initialCampaignDraft, information: { ...initialCampaignDraft.information, name: 'Antigo' } }
    expect(_ignored).toEqual(initialCampaignDraft.redemption)
    localStorage.setItem(campaignDraftStorageKey, JSON.stringify(oldDraft))

    const loaded = loadCampaignDraft()
    expect(loaded.information.name).toBe('Antigo')
    expect(loaded.redemption).toEqual(newCampaignRedemption())
  })
})
