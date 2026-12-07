import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import ts from 'typescript'

export const root = fileURLToPath(new URL('..', import.meta.url))
const read = path => readFileSync(join(root, path), 'utf8')

export function generatedDocuments() {
  const seen = new Set()
  const specs = []
  for (const folder of ['completed', 'in-progress', 'archive']) {
    for (const name of readdirSync(join(root, 'docs/specs', folder)).filter(name => /^US-.*\.md$/.test(name)).sort()) {
      const heading = read(`docs/specs/${folder}/${name}`).split(/\r?\n/).find(line => line.startsWith('# '))
      const id = heading?.match(/US-\d+[A-Z]?/)?.[0]
      if (!id || seen.has(id)) throw new Error(`ID ausente ou repetido: ${folder}/${name} (${id})`)
      seen.add(id)
      const status = { completed: 'Entrega registrada', 'in-progress': 'Em revisão / pendente', archive: 'Arquivada / substituída' }[folder]
      specs.push({ id, row: `| ${id} | [${name}](${folder}/${name}) | ${status} |` })
    }
  }
  const specIndex = '# Índice de especificações\n\nGerado por `npm run docs:generate`. IDs com sufixos distinguem numerações históricas repetidas; os nomes de arquivo foram preservados para manter referências antigas. Use o ID completo e o link, não apenas o número legado. Novas specs usam número ainda não reservado.\n\nCompleted registra entregas históricas, não substitui o [estado vigente](../PROJECT_STATE.md). Archive contém versões substituídas; checklists incompletos em in-progress não são declarados concluídos por este índice.\n\n| ID canônico | Arquivo histórico | Situação |\n| --- | --- | --- |\n' + specs.sort((a, b) => a.id.localeCompare(b.id)).map(item => item.row).join('\n') + '\n'

  const constants = new Map()
  const parse = path => ts.createSourceFile(path, read(path), ts.ScriptTarget.Latest, true)
  function visit(node, callback) { callback(node); ts.forEachChild(node, child => visit(child, callback)) }
  for (const path of ['src/components/layout/navigation.ts', 'src/navigation/routes.tsx']) {
    visit(parse(path), node => {
      if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer && ts.isStringLiteral(node.initializer)) constants.set(node.name.text, node.initializer.text)
    })
  }
  const routes = []
  visit(parse('src/navigation/routes.tsx'), node => {
    if (ts.isPropertyAssignment(node) && node.name.getText() === 'path') {
      const value = ts.isStringLiteral(node.initializer) ? node.initializer.text : constants.get(node.initializer.getText())
      if (!value) throw new Error(`Rota não resolvida: ${node.initializer.getText()}`)
      routes.push(value)
    }
  })
  const calls = []
  function scan(folder) {
    for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
      const path = `${folder}/${entry.name}`
      if (entry.isDirectory()) scan(path)
      else if (path.endsWith('.ts') && !path.includes('.test.')) {
        const source = parse(path)
        visit(source, node => {
          if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression)) return
          const { expression, name } = node.expression
          if (expression.getText(source) !== 'api' || !['get', 'post', 'put', 'delete', 'patch'].includes(name.text)) return
          const argument = node.arguments[0]
          if (!argument) return
          const url = argument.getText(source).replaceAll('`', '').replaceAll('|', '\\|')
          calls.push(`| ${name.text.toUpperCase()} | ${url} | [${path}](../${path}) |`)
        })
      }
    }
  }
  scan('src/services')
  const codeMap = '# Inventário do código\n\nGerado por `npm run docs:generate`; não é um contrato de API. Consultas, parâmetros e validação permanecem nos serviços e schemas. Expressões dinâmicas são mostradas como no código, sem inventar endpoints.\n\n## Rotas\n\nFonte: [routes.tsx](../src/navigation/routes.tsx). Guards, papéis e carregamento: [ROUTING.md](ROUTING.md).\n\n' + routes.map(path => `- \`${path}\``).join('\n') + '\n\n## Chamadas HTTP nos serviços\n\n| Método | URL ou expressão no código | Fonte |\n| --- | --- | --- |\n' + calls.sort().join('\n') + '\n'
  return new Map([['docs/specs/README.md', specIndex], ['docs/CODE_MAP.md', codeMap]])
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  for (const [path, text] of generatedDocuments()) writeFileSync(join(root, path), text)
  console.log(`Índices atualizados em ${relative(root, join(root, dirname('docs/CODE_MAP.md')))}.`)
}
