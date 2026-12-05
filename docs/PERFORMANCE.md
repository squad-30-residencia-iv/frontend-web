# Carregamento das páginas — F-09 / US-044

## Assistente e catálogo — F-21/F-22 / US-046

O assistente memoiza a serialização do rascunho, validações do resumo e bloqueio de persistência. O catálogo e as opções mantêm referências estáveis. Alterações em uma seção não exigem revalidar as demais; continuar e salvar continuam validando os dados atuais, inclusive datas. Não há debounce nem atraso na atualização dos campos.

`fetchNetworkStores` compartilha consultas em andamento e mantém resultados em memória por 30 segundos, separados por rede. Trocar o token descarta o cache anterior; mutações cadastrais e importação de lojas também o invalidam. Falhas são removidas, permitindo nova tentativa. Resposta de lojas fora do formato de lista gera erro, sem ser confundida com ausência de lojas.

O backend consultado exige `regionId` em `/establishments`. Mantido esse contrato, com até quatro consultas simultâneas e ordem das regiões preservada. A primeira carga ainda faz uma consulta de regiões mais uma por região: eliminar esse N+1 requer endpoint de lojas por rede no backend. Não foram adicionados parâmetros fictícios, biblioteca de cache ou alterações no backend. O tratamento de falha geral do catálogo no assistente foi preservado; esta entrega não apresenta resultados parciais como catálogo completo.

Testes específicos cobrem concorrência, compartilhamento, expiração, redes/sessões, invalidação, resposta inválida e rede vazia. A suíte existente cobre as regras e navegação do assistente. Não foi realizado benchmark de digitação em navegador.

As páginas internas são declaradas com `React.lazy(() => import(...))` em `src/navigation/routes.tsx`. Os imports ficam no escopo do módulo, preservando o cache entre renders. Login, 404 e a página pequena de campanha não encontrada permanecem disponíveis na entrada.

As 12 páginas dinâmicas são Home, gerenciamento, criação/edição, detalhes de campanha, Vouchers, histórico de voucher, Auditoria, detalhes da operação, Relatórios, Cadastros, Aplicações e Grupos. Criação e edição compartilham o mesmo módulo.

`RouteContent` fornece `Suspense` com o `Loading` existente e uma boundary de erro. Falha no download mostra mensagem e **Recarregar página**: um novo render não refaz um import rejeitado em cache pelo React.lazy. A boundary reinicia quando muda o pathname. As guardas de sessão e papel impedem renderizar as páginas protegidas; declarar um componente lazy não baixa o módulo.

O helper `isCampaignGuid` foi movido para `services/campaignId.ts`, mantendo o reexport pelo serviço antigo. Isso evita que uma simples validação na tabela de rotas importe os schemas e o serviço inteiro de campanhas na entrada. A regra de Guid não mudou.

## Ilustração

`CampaignIllustration` agora usa `src/assets/campaign-illustration.svg` via imagem decorativa (`alt=""`, `aria-hidden`, dimensões e comportamento responsivo preservados). O SVG foi extraído por renderização do componente original e comparado ao markup do commit anterior: desenho idêntico. Nenhum redesenho nem nova imagem gerada por IA.

O arquivo tem 5.811 bytes e é emitido como asset externo com hash pelo Vite. Não fica embutido no JavaScript nem inline no HTML. Revisão visual manual não foi realizada; a equivalência do markup foi verificada por script.

## Medição do build

Base da US-043: entrada única de 989,04 kB (gzip 305,32 kB). Build desta entrega:

| Medida | Antes | Depois |
| --- | ---: | ---: |
| JavaScript inicial, incluindo imports estáticos transitivos | 989,04 kB | 484,66 kB |
| Gzip inicial | 305,32 kB | 158,66 kB |
| Páginas internas dinâmicas | 0 | 12 |

Redução de aproximadamente 51% do JavaScript inicial e 48% em gzip. O cálculo percorreu o grafo de imports estáticos do manifesto, sem contar como inicial o conteúdo de `dynamicImports`. Confirmado que nenhuma das 12 páginas internas está nesse grafo.

`vite.config.ts` habilita `build.manifest`; após `npm run build`, consultar `dist/.vite/manifest.json`. Os chunks compartilham dependências, evitando duplicar biblioteca por página. O CSS global do tema e HeroUI continua inicial; CSS específico das páginas acompanha os módulos.

Isso mede tamanho de arquivos, não LCP, TTI ou velocidade percebida. Não foram realizados benchmarks em navegador nem alterado manualChunks/chunkSizeWarningLimit para apenas esconder avisos.

## Testes e escopo

Testes verificam carregamento, resolução do módulo, erro com recuperação, guardas antes do import e regressões de navegação/formulários. Testes de integração que esperavam páginas síncronas agora aguardam o conteúdo com findByRole, preservando as mesmas asserções funcionais.

Spec: `docs/specs/completed/US-044-code-splitting.md`. Resultados finais de verify/build e arquivos alterados são registrados na spec. Nenhum endpoint, contrato HTTP, regra de formulário ou dependência foi alterado; sem commit/push automático.

## Validação final

- npm run verify aprovado: TypeScript e 488 testes em 52 arquivos.
- npm run build aprovado; manifesto e grafo de imports estáticos conferidos, todos os chunks abaixo de 500 kB. Restam avisos de anotação PURE do Zod.
- git diff --check aprovado; SVG conferido contra o markup do desenho anterior, sem cores herdadas nem referências externas.
