# US-043 — Roteamento do portal (F-10 e F-11)

## Pedido aprovado
Na branch `feat/refactor/roteamento-portal`, implementar F-10/F-11 do relatório `Downloads/squad-30__frontend-web.md`. O relatório analisou 5a32eeb; o código atual já protege sessão e valida Guid (US-039), mas mantém resolução manual e login como fallback.

## Escopo e contratos
- Usar o react-router v7 já instalado, BrowserRouter e tabela declarativa de rotas com useRoutes, Outlet e useParams. Retirar resolveRoute/usePathname e regex de seleção das páginas do App.
- Preservar `/` e `/login` como entradas explícitas de login, todas as rotas existentes, query/hash, papéis e validação de Guid antes da API.
- Wildcard `*` público mostra 404 com retorno ao login ou à Home conforme sessão; endereço inválido não vira login implicitamente.
- Adaptador dos helpers navigate/replaceRoute delega ao React Router quando montado. Fora do App (testes isolados), mantém somente escrita no histórico; não emitir PopStateEvent sintético.
- Auditoria preserva seu estado validado no location.state do React Router, inclusive Voltar/Avançar. URL de filtros de Relatórios mantém metadados do histórico.
- Preservar confirmação de descarte e beforeunload existentes do wizard. Resetar scroll em navegação nova entre páginas, sem zerar no POP do navegador ou na aplicação de filtros.
- Não incluir F-09/code-splitting, F-13/login, F-15/defaults, ESLint, backend ou outras refatorações da auditoria.

## Checklist
- [x] Tabela de rotas e parâmetros, guarda e papéis preservados.
- [x] 404 acessível, retorno adequado para sessão presente/ausente.
- [x] Helpers delegam ao Router sem eventos sintéticos; query/hash/estado preservados.
- [x] Testes de rotas públicas/protegidas, 404, parâmetros, histórico e regressões.
- [x] npm run verify e npm run build aprovados.
- [x] Documentação/PROJECT_STATE atualizados.

## Referências
- Relatório local, seções F-10 e F-11, lidas antes das alterações.
- Tipos instalados do react-router v7 em node_modules.
- Documentação oficial: https://reactrouter.com/7.18.7/start/declarative/routing e API useNavigate.

## Decisões de implementação
+- BrowserRouter/useRoutes (modo declarativo), usando a biblioteca instalada; sem loaders de dados ou lazy imports nesta fatia. A tabela fica em navigation/routes.tsx e App contém somente a montagem.
+- NavigationBridge usa useNavigate em useLayoutEffect, garantindo que redirecionamentos de autenticação encontrem o Router. Helpers mantêm as assinaturas existentes.
+- NotFoundPage é pública, sem conteúdo privado, e oferece retorno conforme sessão. Caminhos de campanhas com id inválido continuam na página específica de campanha não encontrada, não na 404 genérica.
+- Testes de página sem sessão usam a mesma tabela via AppWithoutSessionGuard; App de produção sempre aplica a guarda.
+- Auditoria aceita entradas antigas e location.state do Router; Relatórios usa replace para sua query sem perder o estado do histórico.

## Validação do ambiente
+- npm ci --ignore-scripts alinhou node_modules ao lockfile existente: Vitest 4.1.12 e Vite 7.3.8. Nenhuma alteração em package.json/package-lock ou hooks.
+- Node local 23.3.0 gerou avisos de engine; a instalação também reportou dois alertas altos nas dependências travadas. Não aplicar audit fix ou trocar versões nesta task.
+- Primeira rodada focada, antes da sincronização: 54 testes passaram. Rodada com versões do lockfile encontrou duas expectativas incorretas dos testes novos (papel alertdialog e contagem acumulada do mock de scroll), corrigidas; 20 testes de App/navegação passaram em seguida.
+- A suíte completa identificou fixtures antigas que tratavam 01/12/2026 como futura. Ajustar somente o relógio dos testes afetados para 30/11/2026; manter as regras e o relógio real da aplicação.

## Arquivos
+Criados: src/navigation/routes.tsx, NavigationBridge.tsx, routerNavigation.ts, routerNavigation.test.tsx; src/pages/NotFoundPage.tsx e NotFoundPage.css; docs/ROUTING.md e esta spec.
+
+Alterados: src/App.tsx e App.test.tsx; src/navigation/navigate.ts, replaceRoute.ts e auditNavigation.ts; src/pages/ReportsPage.tsx; src/test/routes.tsx e setup.ts; agents.md e docs/PROJECT_STATE.md. Os testes antigos afetados pela passagem do tempo serão registrados no resultado final.

## Correção das fixtures de tempo durante a validação
A primeira execução completa teve 421 testes aprovados e 63 falhas em quatro arquivos, todas ligadas ao início fixo em 01/12/2026 ter virado passado. Criado src/test/campaignClock.ts e aplicado somente a CreateCampaignPage.test.tsx, CampaignDetailsPage.test.tsx, campaignRepository.test.ts e campaignReview.test.ts. O relógio de referência é 30/11/2026; timers continuam reais. Nenhuma validação de produção foi relaxada nem data de produção alterada.

## Verificações após ajuste de relógio
- Os quatro arquivos afetados passaram: 107 testes aprovados com Vitest 4.1.12.
- npm run build aprovado com Vite 7.3.8 (avisos de anotação PURE do Zod e bundle acima de 500 kB). Code-splitting permanece na tarefa F-09.
- Execução completa final: npm run verify aprovado, TypeScript e 484 testes em 51 arquivos, com Vitest 4.1.12.

## Resultado final
F-10 e F-11 concluídos: React Router em uso, rotas declarativas, 404 e histórico preservados. Verify: 484/484 testes, 51/51 arquivos. Build aprovado; diff --check aprovado. Sem alteração no backend, .env, manifesto/lockfile, commit ou push.
