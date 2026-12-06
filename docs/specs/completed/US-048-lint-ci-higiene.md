# US-048 — Lint no CI e higiene (F-19/F-24)

## Escopo
Adicionar ESLint flat config com TypeScript, regras de hooks e acessibilidade JSX. Integrar lint ao verify e CI, preservando testes e build. Corrigir violações sem desabilitar regras de hooks ou mascarar erros. Ignorar somente artefatos gerados e dependências. Manter compatibilidade com Node 20 do CI, usando ESLint 9.

Remover somente o arquivo acidental rastreado `tatus --short`, após conferir seu conteúdo. Não alterar backend, CSS ou o comportamento do hook de push (F-27, outra entrega). Não adicionar bloqueio genérico a arquivos sem extensão, pois nomes como LICENSE são legítimos.

## Aceite
- [x] Lint com TypeScript, hooks e JSX acessível; verify e CI executam a análise.
- [x] Violações corrigidas, sem bypass de hooks.
- [x] Arquivo acidental removido.
- [x] Verify/build aprovados e documentação atualizada; sem commit/push.

## Resultado

- npm run verify aprovado: TypeScript, ESLint sem avisos e 535 testes em 58 arquivos.
- npm run build aprovado (avisos existentes de anotação PURE do Zod).
- npm audit --omit=dev --audit-level=high: zero vulnerabilidades.
- Quatro verificações em memória confirmaram bloqueio de hook condicional, dependência omitida e imagem sem descrição, e aceitação de região nomeada focável.
- npm ls confirmou versões diretas sem conflito; git diff --check aprovado.

## Ajustes e decisões

Dependências e lockfile do ESLint adicionados; lint integra verify e Standard CI. Regras específicas preservam regiões de rolagem acessíveis e distinguem papel de domínio de ARIA em componentes. Nenhuma supressão de hooks. Removido autofocus dos campos de diálogo, preservando foco de validação; nome acessível dos checkboxes explicitado. Validador de informação aceita apenas information para manter a memoização correta; detalhe local continua assinando mudanças do repositório. Regex de controles reescrito com comparação de caracteres, mantendo proteção do redirecionamento. Ajustados whitespace e variáveis de testes.

A auditoria de produção exigiu patch do React Router de 7.18.4 para 7.18.7. A série ESLint 9 é mantida pela compatibilidade declarada do plugin de acessibilidade; descontinuação e migração futura documentadas. Alerta transitivo ws de desenvolvimento permanece documentado, fora da auditoria de produção. Nenhuma atualização forçada, alteração no backend ou no comportamento do hook F-27.

Arquivo acidental tatus --short inspecionado e removido. Documentos FRONTEND_LINT.md, PROJECT_STATE.md e agents.md atualizados. Sem commit/push.
