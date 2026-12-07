# Estado atual — Portal de Campanhas
Atualizado em 2026-12-07 (US-054). Fonte de navegação documental: [docs/README](README.md). Histórico anterior em [snapshot arquivado](archive/PROJECT_STATE-2026-12-06.md).

## Funcionamento vigente
- React Router com rotas protegidas, 404 e páginas internas sob demanda; Home tem cabeçalho próprio. Papéis vêm da sessão, sem gestor padrão.
- Vercel tem CSP/cabeçalhos em vercel.mjs, com origem da API HTTPS explícita; aplicação no CDN e revisão no Preview dependem de deploy (US-053).
- Login JWT usa services/api e VITE_API_BASE_URL; VITE_USE_MOCK seleciona MSW em desenvolvimento. Expiração reativa e sincronização entre abas; logout local, sem auth/me ou logout remoto.
- Home/gerenciamento consultam a rede da sessão. Campanhas reais usam Guid e status da API; edição somente em rascunho, duplicação fora dele.
- Analista submete; gestor aprova/reprova; ambos pausam ativa e encerram ativa/pausada, com confirmação e feedback. Sem reativação.
- Wizard tem seis etapas: informações, benefícios/quantidade, regras/público, onde vale, uso do voucher e revisão. Salva rascunho na API com retomada de gravação parcial.
- Desconto único; validade em dias; escopo/canais e uso no resgate seguem os DTOs atuais. Público enviado como AllCustomers; condições cumulativas (E).
- Lote seleciona grupos cadastrados e grava vínculos; não importa CSV nem emite vouchers pelo portal. Revisão avisa a emissão no início da vigência pelo backend.
- Vouchers/histórico, Relatórios e Auditoria consultam API com rede. Sem rede autenticada mostram estado explícito; testes isolados podem usar repositório local.
- Cadastros, aplicações satélite e grupos são restritos ao administrador. Aplicações validam respostas HTTP e rede; segredos só são revelados na criação/rotação.
- Serviços de campanhas separados por responsabilidade; helpers compartilhados de CSV, Guid, objetos e erros. Catálogo de lojas tem cache de 30s por rede/sessão e até quatro consultas simultâneas.
- Login usa CSS semântico/tokens; fonte auxiliar ampliada. Inline de ProtectedRoute e Aplicações foi substituído por classes.

## Validação e processo
- npm run verify executa tipos, lint sem avisos e testes; npm run build gera produção. Validação atual: 587 testes/60 arquivos, tipos, lint e build aprovados na US-054.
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

## Último bloco
- US-054 (F-04): validação runtime de aplicações satélite, escopos, status, rede e segredos, sem alteração do backend. F-01 (armazenamento do JWT) e F-14 (revogação) continuam pendentes.
- Blocos da lista inicial do Grupo 4 implementados; F-22 permanece mitigado no front e a revisão visual US-049 segue pendente. Demais achados do relatório completo não entram automaticamente neste escopo.
- Próximas mudanças devem atualizar fatos/pendências relevantes, sem acrescentar diário a este arquivo. Consultar detalhes na spec e no PR.
