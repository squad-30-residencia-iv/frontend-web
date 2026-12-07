import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const forbidden = [
  'mockServiceWorker',
  'msw/browser',
  'setupWorker',
  'Analista@123',
  'Gestor@123',
  'Admin@123',
]

async function filesUnder(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) files.push(...await filesUnder(full))
    else files.push(full)
  }
  return files
}

try {
  await stat(dist)
} catch {
  console.error('dist/ ausente. Rode npm run build antes de check:prod-bundle.')
  process.exit(1)
}

const hits = []
for (const file of await filesUnder(dist)) {
  const relative = path.relative(dist, file).replaceAll('\\', '/')
  const text = await readFile(file, 'utf8').catch(() => '')
  for (const token of forbidden) {
    if (relative.includes(token) || text.includes(token)) {
      hits.push(`${relative}: ${token}`)
    }
  }
}

if (hits.length > 0) {
  console.error('F-25: o bundle de producao nao pode levar MSW nem senha de mock:')
  for (const hit of hits) console.error(`  ${hit}`)
  process.exit(1)
}

console.log('F-25: dist/ sem MSW nem senhas dos mocks.')
