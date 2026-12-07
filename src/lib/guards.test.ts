import { describe, expect, it } from 'vitest'
import { isRecord } from './guards'

describe('isRecord', () => {
  it('aceita objetos e mantém a semântica dos guards anteriores', () => {
    expect(isRecord({ id: '1' })).toBe(true)
    expect(isRecord([])).toBe(true)
    for (const value of [null, undefined, 'texto', 1, false]) expect(isRecord(value)).toBe(false)
  })
})
