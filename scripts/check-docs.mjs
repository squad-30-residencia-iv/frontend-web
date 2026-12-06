import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { generatedDocuments, root } from './generate-docs.mjs'

const errors = []
for (const [path, expected] of generatedDocuments()) {
  if (!existsSync(join(root, path)) || readFileSync(join(root, path), 'utf8') !== expected) errors.push(`${path}: execute npm run docs:generate`)
}
const currentDocs = ['README.md', 'agents.md', ...readdirSync(join(root, 'docs')).filter(name => name.endsWith('.md')).map(name => `docs/${name}`)]
for (const path of currentDocs) {
  const text = readFileSync(join(root, path), 'utf8')
  for (const match of text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    const link = match[1].replace(/^<|>$/g, '').split('#')[0]
    if (!link || /^(https?:|mailto:)/.test(link)) continue
    if (!existsSync(resolve(root, dirname(path), decodeURIComponent(link)))) errors.push(`${path}: link ausente ${link}`)
  }
}
const lines = readFileSync(join(root, 'docs/PROJECT_STATE.md'), 'utf8').trimEnd().split(/\r?\n/).length
if (lines > 60) errors.push(`PROJECT_STATE.md tem ${lines} linhas; mantenha apenas o estado vigente (até 60).`)
if (errors.length) throw new Error(errors.join('\n'))
console.log(`Documentação conferida: IDs únicos, índices atuais, links de entrada e PROJECT_STATE com ${lines} linhas.`)
