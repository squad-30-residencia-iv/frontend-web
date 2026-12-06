import { afterEach, describe, expect, it, vi } from 'vitest'
import { csvCell, downloadCsv, serializeCsv } from './csv'

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

describe('CSV compartilhado', () => {
  it.each(['=SUM(1)', '+1', '-1', '@formula', '  =SUM(1)', '\t=SUM(1)', '\rformula', '\nformula'])('neutraliza conteúdo interpretável como fórmula: %s', value => {
    expect(csvCell(value).replace(/^"/, '').startsWith("'")).toBe(true)
  })

  it('preserva o formato dos relatórios e permite aspas obrigatórias na auditoria', () => {
    const rows = [['Nome', 'Valor'], ['Loja; "Centro"', '20,5']]
    expect(serializeCsv(rows)).toBe('Nome;Valor\r\n"Loja; ""Centro""";20,5')
    expect(serializeCsv([['Nome', 'Valor']], true)).toBe('"Nome";"Valor"')
    expect(csvCell('João')).toBe('João')
  })

  it.each(['á', '\uFEFFá'])('inclui um único BOM e libera recursos se o clique falha: %s', content => {
    const create = vi.fn<(blob: Blob) => string>(() => 'blob:csv')
    const revoke = vi.fn()
    vi.stubGlobal('URL', class extends URL {
      static createObjectURL = create
      static revokeObjectURL = revoke
    })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => { throw new Error('Falha no clique') })
    expect(() => downloadCsv('teste.csv', content)).toThrow('Falha no clique')
    expect(create.mock.calls[0][0].type).toBe('text/csv;charset=utf-8')
    expect(create.mock.calls[0][0].size).toBe(new Blob(['\uFEFFá']).size)
    expect(revoke).toHaveBeenCalledWith('blob:csv')
    expect(document.querySelector('a[download]')).toBeNull()
  })
})
