# Estado atual — Portal de Campanhas
Atualizado em 2026-12-07 (merge staging: cookie US-045 + F-25 + US-054). Fonte de navegação documental: [docs/README](README.md). Histórico anterior em [snapshot arquivado](archive/PROJECT_STATE-2026-12-06.md).

## Funcionamento vigente
- React Router com rotas protegidas, 404 e páginas internas sob demanda; Home tem cabeçalho próprio. Papéis vêm da sessão, sem gestor padrão.
- Vercel tem CSP/cabeçalhos em vercel.mjs, com origem da API HTTPS explícita; aplicação no CDN e revisão no Preview dependem de deploy (US-053).
- Login: `POST /auth/login` grava cookie HttpOnly `vc_session` e JSON `{ expiresIn, message, profile }` sem `token`. O `localStorage` guarda perfil e instante de expiração. Chamadas usam `withCredentials` e `X-Requested-With`. Sair chama `POST /auth/logout` (revoga `jti`). Expiração reativa (timer, foco, visibilidade, outras abas) e redirecionamento seguro. Sem `GET /auth/me`. `VITE_USE_MOCK` seleciona MSW só em desenvolvimento; o worker não entra no `dist` (F-25).
- Home/gerenciamento consultam a rede da sessão. Campanhas reais usam Guid e status da API; edição somente em rascunho, duplicação fora dele.
- Analista submete; gestor aprova/reprova; ambos pausam ativa e encerram ativa/pausada, com confirmação e feedback. Sem reativação.
- Wizard tem seis etapas: informações, benefícios/quantidade, regras/público, onde vale, uso do voucher e revisão. Salva rascunho na API com retomada de gravação parcial.
- Desconto único; validade em dias; escopo/canais e uso no resgate seguem os DTOs atuais. Público enviado como AllCustomers; condições cumulativas (E).
- Lote seleciona grupos cadastrados e grava vínculos; não importa CSV nem emite vouchers pelo portal. Revisão avisa a emissão no início da vigência pelo backend.
- Vouchers/histórico, Relatórios e Auditoria consultam API com rede. Sem rede autenticada mostram estado explícito; testes isolados podem usar repositório local.
- Cadastros, aplicações satélite e grupos são restritos ao administrador. Aplicações validam respostas HTTP e rede (`isActive`/`clientSecret`); segredos só são revelados na criação/rotação.
- Serviços de campanhas separados por responsabilidade; helpers compartilhados de CSV, Guid, objetos e erros. Catálogo de lojas tem cache de 30s por rede/sessão e até quatro consultas simultâneas.
- Login usa CSS semântico/tokens; fonte auxiliar ampliada. Inline de ProtectedRoute e Aplicações foi substituído por classes.

## Validação e processo
- npm run verify executa tipos, lint sem avisos e testes; npm run build gera produção; `check:prod-bundle` recusa MSW no `dist`.
- CI executa auditoria de produção, verify e build. Hooks locais são instalados explicitamente; falha técnica bloqueia, ausência de mudança documental apenas avisa (US-050 concluída).
- agents.md é a única fonte de instruções. Índices de [specs](specs/README.md) e [código](CODE_MAP.md) são gerados; arquivos históricos não definem o comportamento atual.

## Pendências e limites reais
- F-22: eliminar o N+1 inicial exige endpoint de lojas por rede no backend; o front já limita concorrência/cache.
- Teto monetário percentual, múltiplas restrições e outros dados sem DTO não são descartados silenciosamente: envio é bloqueado ou exibido com aviso conforme o contrato.
- Configurações que a edição não representa mantêm avisos antes de substituir; evoluir a UX/DTO conforme futuras tasks.
- Público Restricted e tags dependem de evolução acordada; não simular filtros ou funcionalidades ignoradas pela API.
- Revisão visual desktop/mobile do login US-049 pendente: host do navegador indisponível; testes/build não comprovam equivalência visual.
- Cadastros contra API real ainda precisam da conferência manual documentada; testes HTTP usam MSW.
- ESLint 9 mantido por compatibilidade do plugin a11y; migração depende de suporte. ws de desenvolvimento atualizado na US-051; auditoria completa sem alertas, conforme [lint](FRONTEND_LINT.md).
- Sem `GET /auth/me`; sessão no cliente usa perfil + `expiresAt`, não reconstitui só pelo cookie.

## Último bloco
- US-045 (Grupo 1): sessão por cookie, sem JWT no `localStorage`, logout remoto e timer de expiração.
- US-044 (F-25): MSW fora do bundle de produção.
- US-054 (F-04): validação runtime de aplicações satélite, escopos, status, rede e segredos.
- US-052: revalidação da sessão ao focar a aba e entre janelas, sobre `expiresAt` (não JWT).
- Grupo 4 (F-10/F-11 e demais F-* desta branch) mesclado na staging; F-22 permanece mitigado no front e a revisão visual US-049 segue pendente.
- Próximas mudanças devem atualizar fatos/pendências relevantes, sem acrescentar diário a este arquivo. Consultar detalhes na spec e no PR.
