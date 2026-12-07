import { execFileSync } from 'node:child_process'
import { chmodSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export function installHooks(runGit, root, makeExecutable = () => {}) {
  const actual = runGit(['rev-parse', '--show-toplevel']).trim()
  const normalize = value => process.platform === 'win32' ? resolve(value).toLowerCase() : resolve(value)
  if (normalize(actual) !== normalize(root)) throw new Error('Execute no clone frontend-web, não no repositório pai.')
  makeExecutable()
  runGit(['config', '--local', 'core.hooksPath', 'scripts/hooks'])
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const cwd = fileURLToPath(new URL('..', import.meta.url))
  installHooks(
    args => execFileSync('git', args, { cwd, encoding: 'utf8' }), cwd,
    () => chmodSync(fileURLToPath(new URL('./hooks/pre-push', import.meta.url)), 0o755),
  )
  console.log('Hook local instalado explicitamente em scripts/hooks.')
}
