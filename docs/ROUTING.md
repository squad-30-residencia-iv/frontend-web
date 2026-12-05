# Roteamento do portal — F-10 e F-11

O `react-router` v7 já presente no lockfile passa a resolver as rotas. `App.tsx` monta `BrowserRouter`, `NavigationBridge` e `PortalRoutes`. A seleção manual por regex e o fallback para Login foram removidos.

## Rotas

| Caminho | Página / regra |
| --- | --- |
| `/`, `/login` | Login público; preservado o redirecionamento existente de quem já tem sessão |
| `/home` | Home, com sessão |
| `/campanhas` | Gerenciamento, com sessão |
| `/campanhas/nova` | Criação, com sessão; rota estática tem prioridade sobre o parâmetro |
| `/campanhas/:campaignId` | Detalhes; Guid validado antes da API |
| `/campanhas/:campaignId/editar` | Edição; Guid validado antes da API |
| `/vouchers`, `/vouchers/:voucherId/historico` | Consulta e histórico, com sessão |
| `/auditoria`, `/auditoria/:operationId` | Auditoria e detalhe, com sessão |
| `/relatorios` | Relatórios, com sessão |
| `/cadastros`, `/grupos` | Sessão obrigatória; as páginas mantêm sua restrição ao administrador |
| `/aplicacoes` | Sessão e papel administrador exigidos na rota |
| `*` | Página não encontrada, pública; oferece login ou Home conforme sessão |

Os parâmetros são lidos por `useParams`, sem uma segunda decodificação manual. As páginas parametrizadas mantêm `key` pelo id para não reutilizar estado de outro registro. A validação de Guid da US-039 continua obrigatória e não foi afrouxada. Rotas permanecem sensíveis a maiúsculas; barra final é aceita pelo Router.

## Navegação e histórico

- `navigate` e `replaceRoute` continuam disponíveis aos callbacks de páginas e autenticação, mas delegam a `useNavigate` registrado pelo `NavigationBridge`. Push adiciona entrada; replace substitui. Nenhum helper emite `PopStateEvent` sintético.
- Fora da árvore do App, os helpers só escrevem no histórico para testes isolados. Esse caminho não é um segundo roteador nem contorna o guard de produção.
- O estado de UI fica em `location.state` (armazenado como `history.state.usr` pelo Router). `readNavigationState` também aceita o formato antigo. Auditoria valida o conteúdo por Zod, grava a entrada da lista antes do detalhe e preserva filtros/página no retorno e no Voltar/Avançar nativos.
- Relatórios substitui sua query com `replaceRoute`, preservando hash e estado, sem apagar os metadados do Router nem adicionar entradas ao histórico.
- Sidebar, breadcrumbs e links existentes mantêm Ctrl/Cmd/Shift/Alt e abertura em outra aba. A confirmação de descarte e o beforeunload existentes do assistente foram preservados.
- Navegação PUSH/REPLACE para outro pathname volta ao topo. Mudança apenas de filtros e navegação POP não são zeradas pelo bridge; restauração no POP continua com o navegador. Não foi implementado um armazenamento próprio de posições de scroll.

## 404 e hospedagem

`NotFoundPage` tem `main`, título, mensagem e botão de retorno, usando os tokens e Button existentes. Uma URL desconhecida continua na barra de endereço até o usuário escolher uma ação; ela não monta o Login nem carrega dados privados.

A 404 é uma tela da SPA, não uma alteração de status HTTP do servidor. Como já ocorria com as rotas internas, a hospedagem precisa servir `index.html` nos acessos diretos às URLs do portal. O Vite atende isso em desenvolvimento. Nenhuma configuração de servidor ou backend foi modificada.

## Escopo e validação

Spec: `docs/specs/completed/US-043-roteamento-portal.md`. A dependência `react-router` deixa de estar sem uso, resolvendo F-11 sem removê-la. F-09 (code-splitting) é tratado na US-044, documentada em PERFORMANCE.md; as demais correções da auditoria continuam separadas.

O `npm ci --ignore-scripts` sincronizou apenas node_modules com o lockfile já existente (Vitest 4.1.12/Vite 7.3.8); package.json, package-lock.json e configuração de hooks não foram alterados. A instalação apontou incompatibilidade de engine com o Node 23.3.0 local e dois alertas de severidade alta nas dependências travadas. Não foi aplicado audit fix nesta task. Preferir um runtime suportado pelo projeto para desenvolvimento/CI.

Resultados finais de verify/build e lista de arquivos constam na spec. Testes cobrem 404 com/sem sessão, rotas públicas/protegidas, papéis, parâmetros/Guid, descarte do wizard, query/hash/estado, push/replace, Voltar/Avançar, rolagem e regressões de Auditoria/Relatórios. Não houve commit nem push automático.

Referência: [React Router — Routing](https://reactrouter.com/7.18.7/start/declarative/routing).

## Resultado da entrega

- npm run verify: TypeScript e 484 testes em 51 arquivos aprovados.
- npm run build: aprovado; permanecem avisos de anotação PURE do Zod e bundle maior que 500 kB.
- git diff --check: aprovado.
- Quatro arquivos de testes de campanhas usam o relógio determinístico de src/test/campaignClock.ts; a passagem de 01/12/2026 havia causado 63 falhas na primeira rodada. A validação de vigência em produção permanece inalterada.

## Carregamento sob demanda — US-044
As 12 páginas internas da tabela usam React.lazy/import(). Login e 404 permanecem imediatos. RouteContent fornece loading e recuperação de falha de chunk, com reset por pathname; regras de sessão, papel e Guid permanecem antes de renderizar páginas protegidas. O helper de Guid é leve, sem importar o serviço inteiro do wizard. Veja PERFORMANCE.md.
