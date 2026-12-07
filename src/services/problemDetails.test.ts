import { describe, expect, it } from 'vitest'
import { problemMessage } from './problemDetails'

describe('Mensagem compartilhada de ProblemDetails', () => {
  it('prioriza detail e preserva message usado no login', () => {
    expect(problemMessage({ detail: 'Detalhe', message: 'Mensagem' }, 'Fallback')).toBe('Detalhe')
    expect(problemMessage({ message: 'Credenciais inválidas' }, 'Fallback')).toBe('Credenciais inválidas')
    expect(problemMessage({ errors: { name: ['Nome obrigatório'] } }, 'Fallback')).toBe('Nome obrigatório')
  })

  it.each([null, [], { detail: 5 }, { message: {} }, { detail: ' ', message: '', errors: {} }])('usa fallback para resposta inválida %s', data => {
    expect(problemMessage(data, 'Fallback')).toBe('Fallback')
  })
})
