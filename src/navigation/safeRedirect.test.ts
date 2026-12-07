import { describe, expect, it } from 'vitest'
import { safeInternalPath } from './safeRedirect'

describe('safeInternalPath', () => {
  it.each(['/campanhas?status=active#lista', '/relatorios?period=30d', '/busca%20local'])('preserva destino local %s', path => {
    expect(safeInternalPath(path)).toBe(path)
  })

  it.each([null, undefined, '', 'https://evil.test', '//evil.test', '/\\evil.test', '/%5cevil.test', '/%2f%2fevil.test', '/%00', '/%', '/login', '/login/', '/', '/javascript:alert(1)', '/home\n'])('recusa destino inseguro ou circular %s', path => {
    expect(safeInternalPath(path)).toBe('/home')
  })
})
