# US-046 — Desempenho do assistente e catálogo (F-21/F-22)

## Escopo
Preservar contratos, regras e interface. Memoizar serialização e validações usadas no resumo, sem enfraquecer a validação atual ao continuar/salvar. Estabilizar dependências do catálogo e calcular o aviso de bloqueio uma vez.

O backend local exige regionId em GET /establishments, sem filtro networkId. Não alterar backend nem inventar parâmetro. Consultar regiões e limitar a quatro consultas simultâneas de lojas; cache em memória por rede e sessão, por 30 segundos, compartilhando chamadas em andamento. Remover falhas do cache e recusar respostas que não sejam listas. Não apresentar catálogo parcial como completo.

## Aceite
- [x] Validações de navegação/salvamento preservadas; resumo memoizado por dependências.
- [x] Concorrência limitada, cache isolado e temporário, falhas recuperáveis.
- [x] Testes de concorrência, cache, isolamento e erros; regressão do wizard.
- [x] Verify/build, documentação e PROJECT_STATE atualizados; sem commit/push.

## Limitação
A eliminação definitiva do N+1 depende de endpoint de lojas por rede no backend. Esta entrega reduz concorrência e repetição no frontend.

## Resultado

- npm run verify aprovado: TypeScript e 516 testes em 54 arquivos.
- npm run build aprovado; permanecem avisos de anotações PURE da dependência Zod, sem erro.
- git diff --check aprovado.
- Arquivos: CreateCampaignPage.tsx, services/catalog.ts, services/catalog.test.ts, services/registry.ts, test/setup.ts, docs/PERFORMANCE.md, docs/PROJECT_STATE.md e esta spec.
- Nenhuma alteração no backend, commit ou push.
