# US-051 — Fechamento das pendências locais da auditoria

## Escopo
A lista original do Grupo 4 já foi tratada em blocos anteriores. Encerrar somente resíduos documentados no frontend: atualização compatível do ws transitivo de desenvolvimento e remoção de campaign-change sem uso. Não iniciar F-12/F-14 nem mudanças fora da lista, não alterar backend, rotas, regras ou layout funcional.

Conferir dependentes e faixas antes de atualizar; sem force, overrides ou migração de versão principal. Confirmar ausência de uso das classes antes de removê-las. Registrar o que continua condicionado: F-22 (endpoint por rede), revisão visual US-049 e migração de ESLint conforme suporte do plugin.

## Aceite
- [x] Dependência transitiva atualizada de forma compatível, auditoria completa conferida.
- [x] CSS órfão removido, sem uso em componentes.
- [x] Verify, build, índices e docs aprovados; sem commit/push.

## Resultado final

- ws 8.22.0 -> 8.23.1, transitivo de desenvolvimento do jsdom (faixa ^8.18.0), sem dependência direta, force ou override. O lockfile mudou somente versão, URL e integridade desse pacote.
- npm audit --audit-level=high: zero vulnerabilidades em produção e desenvolvimento.
- npm run verify aprovado: tipos, lint e 545 testes em 59 arquivos.
- npm run build aprovado; avisos existentes de anotação PURE do Zod.
- Seletores campaign-change e campaign-change-negative, incluindo regra mobile, removidos após busca sem ocorrências em componentes. Nenhum teste artificial de nomes de classes adicionado.
- Documentação vigente e índice atualizados; git diff --check aprovado. Sem commit/push ou alteração de backend.

## Limites preservados

Este bloco fecha os resíduos locais da lista inicial, não os 27 achados do relatório completo. F-22 ainda exige endpoint por rede para eliminar o N+1 inicial; revisão visual US-049 continua pendente; ESLint 9 depende de suporte do plugin para futura migração. Não foram iniciadas mudanças de sessão/revogação fora do escopo original.
