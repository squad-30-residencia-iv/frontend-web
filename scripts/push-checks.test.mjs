import { describe, expect, it, vi } from 'vitest'
import { checkPush, readChangedPaths } from './push-checks.mjs'
import { installHooks } from './install-hooks.mjs'

function context(status = 0, paths = []) {
  return { verify: vi.fn(() => status), changedPaths: vi.fn(() => paths), log: vi.fn(), warn: vi.fn() }
}

describe('Pre-push', () => {
  it('bloqueia falha técnica antes da checagem documental', () => {
    const ctx = context(1)
    expect(checkPush(ctx)).toBe(1)
    expect(ctx.changedPaths).not.toHaveBeenCalled()
  })
  it('bloqueia quando verify não consegue iniciar', () => {
    const ctx = context(null)
    expect(checkPush(ctx)).toBe(1)
    ctx.verify.mockImplementation(() => { throw new Error('npm ausente') })
    expect(checkPush(ctx)).toBe(1)
  })
  it('aprova com aviso quando PROJECT_STATE não muda', () => {
    const ctx = context(0, ['src/App.tsx'])
    expect(checkPush(ctx)).toBe(0)
    expect(ctx.verify).toHaveBeenCalledOnce()
    expect(ctx.warn).toHaveBeenCalledWith(expect.stringContaining('somente se'))
  })
  it('aprova sem aviso quando há atualização de estado', () => {
    const ctx = context(0, ['docs/PROJECT_STATE.md'])
    expect(checkPush(ctx)).toBe(0)
    expect(ctx.warn).not.toHaveBeenCalled()
  })
  it('não bloqueia comparação indisponível ou falha de Git', () => {
    const ctx = context(0, null)
    expect(checkPush(ctx)).toBe(0)
    ctx.changedPaths.mockImplementation(() => { throw new Error('sem histórico') })
    expect(checkPush(ctx)).toBe(0)
  })
  it('usa ancestral local se origin/main não existir, sem operações remotas', () => {
    const git = vi.fn().mockReturnValueOnce({ status: 1 }).mockReturnValueOnce({ status: 0, stdout: 'abc\n' }).mockReturnValueOnce({ status: 0, stdout: 'docs/PROJECT_STATE.md\r\nsrc/App.tsx\r\n' })
    expect(readChangedPaths(git)).toEqual(['docs/PROJECT_STATE.md', 'src/App.tsx'])
    expect(git.mock.calls.map(call => call[0][0])).toEqual(['merge-base', 'rev-parse', 'diff'])
  })
  it('retorna indisponível no primeiro commit ou se o diff falhar', () => {
    expect(readChangedPaths(() => ({ status: 1 }))).toBeNull()
    const git = vi.fn().mockReturnValueOnce({ status: 0, stdout: 'abc' }).mockReturnValueOnce({ status: 1 })
    expect(readChangedPaths(git)).toBeNull()
  })
})

describe('Instalação explícita', () => {
  it('configura somente o clone correto e apenas quando invocado', () => {
    const git = vi.fn(() => process.cwd())
    const executable = vi.fn()
    installHooks(git, process.cwd(), executable)
    expect(executable).toHaveBeenCalledOnce()
    expect(git).toHaveBeenLastCalledWith(['config', '--local', 'core.hooksPath', 'scripts/hooks'])
  })
  it('recusa repositório pai sem modificar configuração', () => {
    const git = vi.fn(() => '/')
    const executable = vi.fn()
    expect(() => installHooks(git, process.cwd(), executable)).toThrow('repositório pai')
    expect(executable).not.toHaveBeenCalled()
    expect(git).toHaveBeenCalledOnce()
  })
})
