# Gerenciamento de Campanhas — entrega

## Estado atual — issue #58 (2026-11-29)

- Filtros usam o compartilhado `FilterBar` (mesmo visual de Home e Relatórios) e `CampaignFiltersForm`, com campos compactos, aplicar/limpar, chips removíveis, estado sem filtros e quebra responsiva em 700/420 px.
- Digitar/selecionar altera somente o draft. Aplicar confirma o recorte, remove espaços na busca e volta à página 1. Remover chip altera somente aquele campo aplicado; outras edições pendentes não são aplicadas. Limpar restaura tudo, preservando a rede obrigatória da sessão.
- Sem busca textual, `GET /api/v1/campaigns` envia `networkId`, `page`, `pageSize=7` e status da API quando selecionado (ex.: `PendingApproval`). O corpo continua array; `X-Total-Count` define total e páginas. Não enviar `all`, busca nem período à API.
- Uma leitura completa da rede alimenta os indicadores e mantém a busca global por nome, ignorando caixa e acentos. A consulta paginada é separada: não são chamadas duplicadas. Editar campos não faz requisição. Buscar localmente não perde campanhas de outras páginas. Limpar/remover busca retorna à consulta paginada.
- Compatibilidade: o backend local consultado ainda não tem paginação. Se o cabeçalho de total faltar (inclusive por CORS), a UI usa a coleção completa para filtrar/paginar localmente. O backend atual no GitHub já aceita paginação opcional. Nenhum arquivo do backend foi alterado.
- O período antigo usa referência fixa em 30/11/2024 e permanece somente quando campanhas demonstrativas são injetadas por prop. Na sessão real esse filtro fica oculto: não há parâmetro correspondente no GET.
- Loading desabilita campos, aplicar/limpar, remoção de chips e paginação. Erro mantém estrutura e oferece tentar novamente. Requisições têm timeout de 15 segundos e AbortSignal, sem atualizações após desmontar.
- Spec: `docs/specs/completed/US-033-filtros-dashboard-issue58.md`. Validação automatizada e build registrados na spec ao encerrar. Comparação manual no navegador pendente: host de browser indisponível.
- Referências de contrato: controller e serviço em `squad-30-residencia-iv/backend-api`, branch main, lidos pelo conector GitHub em 2026-11-29; `PagingHeaders.TotalCount = X-Total-Count` (GH-071).

Validação da US-033: `npm run verify` aprovado (419 testes, 43 arquivos) e `npm run build` aprovado. Revisão visual manual pendente.

---

Entrega anterior (registro histórico):

## Padrão encontrado
React 19, TypeScript estrito, Vite, Tailwind 4, HeroUI 3, Lucide; exports nomeados e imports diretos. Sem roteador. Provider oficial de Toast já registrado em main.tsx. Vitest/Testing Library. CSS de novas telas adjacente, sem alterar o login ou os tokens globais.

## Referência e componentes
Reproduzidos sidebar escura, breadcrumb/título, botão Nova campanha, aviso de aprovação, quatro indicadores, busca/filtros, sete colunas, barras/status e paginação. Layout desktop prioritário; em celulares, navegação compacta, indicadores em duas colunas e tabela com rolagem própria.
Reutilizados Button, Input, Select, ConfirmationModal/Modal, Loading, EmptyState, useFeedback e FeedbackProvider. Dropdown oficial HeroUI usado porque não existe equivalente compartilhado; API conferida nos arquivos instalados. ConfirmationModal ganhou action approve, mantendo as anteriores.
Novos componentes: PortalLayout, CampaignManagementPage, CampaignActionsMenu.

## Arquivos
Criados:
- src/types/campaign.ts
- src/data/campaigns.ts
- src/components/layout/PortalLayout.tsx e PortalLayout.css
- src/components/campaigns/CampaignActionsMenu.tsx
- src/pages/CampaignManagementPage.tsx, CampaignManagementPage.css e CampaignManagementPage.test.tsx
- docs/specs/completed/US-003-gerenciamento-campanhas.md
- docs/CAMPAIGN_MANAGEMENT.md
Modificados: src/App.tsx, src/components/ui/ConfirmationModal.tsx e docs/PROJECT_STATE.md.

## Interações e mocks
Busca local ignora acentos e caixa; filtros de status e vigência combináveis, reinício da paginação ao filtrar, 7 itens/página, anterior/próxima e páginas numeradas. Limpar filtros no vazio. Menu acessível abre por teclado, fecha com Escape e retorna foco. Aprovar abre confirmação, permite cancelar, remove o aviso após confirmar e exibe Toast de sucesso local. Nova campanha mostra a mensagem de próxima etapa. Itens de navegação futuros mostram feedback informativo.
Dados: sete campanhas tipadas transcritas da imagem e 73 registros identificados como demonstrativos, totalizando 80 e correspondendo a 24 ativas, 8 agendadas, 3 pausadas e 45 encerradas. Variações percentuais são valores demonstrativos estáticos da referência. Sem requisições ou persistência. isLoading é uma prop para integração futura, sem atraso artificial.

## Acesso
Em frontend-web, executar npm run dev e abrir http://localhost:5173/campanhas. Login mantido em http://localhost:5173/. Nenhuma dependência adicionada.
O handler handleCreateCampaign e PortalLayout ficam prontos para a etapa de criação, sem formulário ou rota vazia.

## Diferenças e limites
- Período inicial Todos os períodos para exibir as sete campanhas de meses distintos; Últimos 30/90 dias usa vigência com base fixa explícita em 30/11/2024, coerente com o mock de 2024.
- Avatar usa ícone Lucide; fotografia da referência não foi fornecida como asset.
- Menu fechado na imagem não revela opções: apresenta aviso desabilitado, sem inventar editar/excluir ou regras críticas.
- Aprovação refere-se ao aviso genérico da imagem e não altera um registro identificado da tabela.
- Revisão visual no navegador não realizada: Computer Use não autorizado a controlar Google Chrome. Responsividade implementada em CSS, sem verificação visual de pixels.

## Validação
npm run build aprovado. Vite emite aviso de bundle JS acima de 500 kB.
npm test -- --run aprovado: 25 testes, incluindo 9 novos.
npm run verify aprovado (TypeScript e 25 testes). Sem script de lint.
Git status e git diff --stat executados. Branch feat/02-criacao_campanhas; repositório sem commits, pasta frontend-web inteira já não rastreada no início. Diff vazio por esse motivo. Nenhum git add, commit ou push.
