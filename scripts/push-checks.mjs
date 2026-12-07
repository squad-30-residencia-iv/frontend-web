/** A validação técnica bloqueia; a memória é consultiva, nunca um bypass do verify. */
export function checkPush({ verify, changedPaths, log = console.log, warn = console.warn }) {
  log('Executando npm run verify (tipos, lint e testes)...')
  let status
  try { status = verify() } catch { status = 1 }
  if (status !== 0) {
    warn('Validação técnica falhou. Corrija os erros antes do push.')
    return 1
  }
  try {
    const paths = changedPaths()
    if (paths === null) warn('Aviso: comparação indisponível. Revise a documentação quando houver mudança de comportamento.')
    else if (!paths.includes('docs/PROJECT_STATE.md')) warn('Aviso: PROJECT_STATE.md não mudou. Atualize-o somente se houver estado ou pendências relevantes a registrar.')
  } catch {
    warn('Aviso: comparação documental indisponível. A validação técnica foi aprovada.')
  }
  log('Validação técnica aprovada.')
  return 0
}

export function readChangedPaths(runGit) {
  let base = runGit(['merge-base', 'HEAD', 'origin/main'])
  if (base.status !== 0) base = runGit(['rev-parse', '--verify', 'HEAD^'])
  if (base.status !== 0 || !base.stdout?.trim()) return null
  const result = runGit(['diff', '--name-only', base.stdout.trim(), 'HEAD'])
  if (result.status !== 0) return null
  return result.stdout.split(/\r?\n/).filter(Boolean)
}
