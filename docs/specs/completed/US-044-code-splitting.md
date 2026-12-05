# US-044 — Carregamento sob demanda (F-09)

## Escopo autorizado
Próximo bloco após F-10/F-11, conforme relatório `squad-30__frontend-web.md`: code-splitting das páginas internas com React.lazy/import(), Suspense e indicador existente. Branch `feat/ajustes-auditoria-front`, inicialmente limpa. Preservar guardas, permissões, Guid, parâmetros, histórico e 404 da US-043.

Login e 404 permanecem imediatos. A ilustração decorativa do login passa de JSX para asset SVG estático gerado a partir do desenho original, sem redesenho. Usar componente de erro de carregamento com opção de recarregar a página (React.lazy mantém rejeições em cache, portanto não prometer retry apenas com novo render).

## Checklist
- [x] Páginas internas carregadas somente ao acessar suas rotas.
- [x] Guardas de sessão/papel continuam antes de renderizar o conteúdo lazy.
- [x] Suspense acessível e recuperação de erro, sem tela em branco.
- [x] SVG original preservado como asset externo e decorativo.
- [x] Testes de carregamento, falha, navegação e regressões.
- [x] Verify/build aprovados; comparar JavaScript inicial com o build anterior (989,04 kB, gzip 305,32 kB).
- [x] Atualizar documentação e PROJECT_STATE; fornecer commit e descrição de PR.

## Limites
Sem backend, dependências novas, alterações na API ou nas regras dos formulários. Não incluir os demais grupos da auditoria. O build deve comprovar chunks separados; não afirmar ganhos de LCP/TTI sem medição em navegador. Nenhum commit ou push automático.

## Implementação e evidências
+- 12 componentes lazy no escopo de navigation/routes.tsx; login/404 e erro pequeno de campanha permanecem imediatos. Guardas antes do conteúdo lazy.
+- RouteContent reúne Suspense, Loading e boundary de erro com recarregamento explícito; key por pathname reinicia a boundary ao trocar página.
+- Validador de Guid extraído para services/campaignId.ts, reexportado por services/campaigns.ts. Importar o serviço completo na rota impedia retirar schemas e wizard da entrada.
+- SVG de 5.811 bytes gerado do componente anterior e conferido contra seu markup via ReactDOMServer: idêntico, exceto a apresentação externa da imagem. Asset emitido separadamente pelo Vite. Revisão visual manual não realizada.
+- Manifesto habilitado em vite.config.ts. Grafo estático da entrada contém somente index-CxzKTCny.js, 484.660 bytes (gzip 158.655). Nenhuma das 12 páginas dinâmicas pertence a esse grafo.
+- Base US-043: 989.040 bytes (gzip aproximadamente 305.320). Redução: 51% em JS, aproximadamente 48% em gzip. Não confundir com medição de LCP/TTI.
+- Build aprovado após retirar um import redundante apontado pelo TypeScript. Todos os chunks abaixo de 500 kB, sem ajustar limite de aviso ou manualChunks; restam avisos de anotação PURE do Zod.
+- Rodada focada aprovada: 136 testes em 5 arquivos, incluindo loading/erro/guardas e fluxos do wizard.
+- A rodada completa identificou testes de Cadastros/Relatórios que assumiam renderização síncrona; esperas ajustadas com as mesmas asserções funcionais. PageHeader também aguarda os módulos das rotas.

## Arquivos
+Criados: src/navigation/RouteContent.tsx e RouteContent.test.tsx; src/services/campaignId.ts; src/assets/campaign-illustration.svg; docs/PERFORMANCE.md; esta spec.
+
+Alterados: src/navigation/routes.tsx; src/components/login/CampaignIllustration.tsx; src/services/campaigns.ts; vite.config.ts; src/pages/CreateCampaignPage.test.tsx, HomePage.test.tsx, ReportsPage.test.tsx, RegistryPage.test.tsx; src/components/shared/PageHeader.test.tsx; agents.md; docs/ROUTING.md e PROJECT_STATE.md.
+
+Sem alteração de backend, .env, dependências ou contratos HTTP. Sem commit/push automático.

## Resultado final
- npm run verify: aprovado, TypeScript e 488 testes em 52 arquivos (Vitest 4.1.12).
- npm run build: aprovado, Vite 7.3.8, manifesto com 12 páginas dinâmicas; entrada de 484,66 kB, gzip 158,66 kB. Todos os chunks abaixo de 500 kB; restam avisos de anotação PURE do Zod.
- Teste de PageHeader consulta o título atual dentro de waitFor: Relatórios substitui o cabeçalho ao resolver o catálogo, e guardar o elemento anterior causava uma asserção instável.
- git diff --check aprovado. Nenhum commit/push automático, alteração no backend, .env ou dependências.
