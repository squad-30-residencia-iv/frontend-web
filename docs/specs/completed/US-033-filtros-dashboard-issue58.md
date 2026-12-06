# US-033A — Filtros do dashboard/gerenciamento (issue #58)

## Escopo aprovado
Implementar o pedido da issue #58: aplicar o padrão visual de Relatórios (referência Figma fornecida na conversa), com campos compactos, aplicar/limpar e chips. Preservar as regras distintas de Home, gerenciamento e Relatórios. Não alterar o backend, autenticação nem ciclo de campanhas.

## Contratos verificados antes da implementação
- Branch de trabalho: `feat/16_filtros-dashboard`; árvore inicialmente limpa.
- Nesta branch, gerenciamento busca toda a rede e filtra/pagina localmente (7 itens). Home usa categorias locais do overview, que vêm vazias no adaptador da API. Relatórios já separa draft/applied.
- Backend local está desatualizado: apenas networkId/status. Controller atual do GitHub confirma paginação opcional page/pageSize, corpo array e total no cabeçalho. Não atualizar nem modificar o backend.
- Manter leitura completa para indicadores e busca global por nome; listagem sem busca usa a paginação da API. Nunca enviar busca, período demonstrativo ou categoria para um endpoint que não os aceita.
- Período de referência 30/11/2024 permanece somente nos dados demonstrativos injetados, oculto na sessão real. Home mantém categoria local, sem inventar catálogo nem opções.

## Implementação
- [x] Componente visual compartilhado com slots de campos, aplicar/limpar e chips acessíveis, tokens e responsividade.
- [x] Home: categoria em edição/aplicada, preservando saudação e cards; campo desabilitado quando não houver categorias.
- [x] Gerenciamento: busca/status/período demonstrativo em edição/aplicados; aplicar/remover/limpar reinicia página, preserva rede e trata loading/erro/vazio.
- [x] Serviço tipado: status válido e paginação positiva; cancelamento e total sem conversão silenciosa de status.
- [x] Relatórios: reutilizar somente a apresentação; preservar contrato e regras de consulta existentes.
- [x] Testes de UI, MSW, query, paginação, estados, ausência de parâmetros inválidos e regressões.
- [x] Executar verify/build e atualizar documentação/PROJECT_STATE.

## Limites
Sem busca textual/período/categoria no GET de campanhas. Busca continua local sobre a rede completa. Não prometer fidelidade pixel a pixel sem revisão no navegador; referência disponível é a imagem fornecida, sem URL de frame.

## Arquivos da entrega
Criados:
- src/components/shared/FilterBar.tsx e FilterBar.css
- src/components/campaigns/CampaignFiltersForm.tsx
- src/pages/CampaignFiltersApi.test.tsx
- src/services/campaignFilters.test.ts
- Esta spec (movida para completed após validação).

Alterados:
- src/pages/CampaignManagementPage.tsx, CampaignManagementPage.css e CampaignManagementPage.test.tsx
- src/pages/HomePage.tsx e HomePage.test.tsx
- src/components/home/CategoryFilter.tsx
- src/components/reports/ReportFiltersForm.tsx
- src/services/campaigns.ts
- src/mocks/handlers/campaigns.ts
- docs/CAMPAIGN_MANAGEMENT.md, HOME.md, REPORTS.md e PROJECT_STATE.md

Removidos: CategoryFilter.css e ReportFiltersForm.css, absorvidos pelo CSS do FilterBar (sem duplicar estilos).

## Verificações e limites de validação
- Primeira rodada focada: 56 testes aprovados (Home, gerenciamento, Relatórios e serviços).
- Segunda rodada focada: 13 testes aprovados (contrato e integração dos filtros); dois cenários adicionais entraram na execução completa.
- Testes incluem edição sem consulta, status, chips, remoção isolada, limpar, reset de página, rede, page/pageSize, campos inválidos, vazio, erro com retry, backend sem cabeçalho, administrador sem rede, cancelamento e re-render sem repetição.
- Referência visual: imagem de Relatórios já enviada pelo usuário e padrão existente. Não foi fornecido frame específico novo. Navegador automatizado indisponível (host de browser); revisão visual manual desktop/viewport ainda pendente. Responsividade implementada via CSS, sem alegação de comparação pixel a pixel.
- API real não foi executada nesta sessão; contrato conferido no código e exercitado com MSW. Backend permaneceu sem alterações (git status limpo).
- Busca por nome ainda exige coleção completa, pois o GET não suporta search. Para eliminar essa leitura no futuro, é necessária extensão real do contrato. Rede da sessão não pode ser removida por chips/limpar.

## Resultado final
- npm run verify: aprovado, TypeScript e 419 testes em 43 arquivos (inclui os 15 cenários novos de serviço e integração da issue #58).
- npm run build: aprovado; avisos de anotação PURE do Zod e bundle acima de 500 kB, sem erros.
- git diff --check: aprovado.
- Sem commit, push ou alteração no backend e no .env.
- Conferência visual manual e execução contra a API real permanecem pendentes; não bloqueiam os resultados automatizados acima.
