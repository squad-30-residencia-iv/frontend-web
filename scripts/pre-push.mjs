import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { checkPush, readChangedPaths } from './push-checks.mjs'

const cwd = fileURLToPath(new URL('..', import.meta.url))
process.exitCode = checkPush({
  // Comando constante: não interpola argumentos do remoto ou dados externos.
  verify: () => spawnSync('npm run verify', { cwd, shell: true, stdio: 'inherit' }).status,
  changedPaths: () => readChangedPaths(args => spawnSync('git', args, { cwd, encoding: 'utf8' })),
})
