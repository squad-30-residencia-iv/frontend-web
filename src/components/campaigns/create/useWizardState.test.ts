import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useWizardState } from './useWizardState'

describe('Estado do assistente', () => {
  it('preserva atualizações funcionais consecutivas e erros de outras etapas', () => {
    const { result } = renderHook(() => useWizardState(true))
    act(() => {
      result.current.setField('draft', current => ({ ...current, information: { ...current.information, name: 'Campanha' } }))
      result.current.setField('draft', current => ({ ...current, information: { ...current.information, voucherDurationDays: '45' } }))
      result.current.setField('errors', { name: 'Informe o nome' })
      result.current.setField('step', 2)
      result.current.setField('visitedBenefits', true)
    })
    expect(result.current.state.draft.information).toMatchObject({ name: 'Campanha', voucherDurationDays: '45' })
    expect(result.current.state).toMatchObject({ step: 2, visitedBenefits: true, errors: { name: 'Informe o nome' } })
    act(() => result.current.setField('errors', {}))
    expect(result.current.state.step).toBe(2)
    expect(result.current.state.errors).toEqual({})
  })
})
