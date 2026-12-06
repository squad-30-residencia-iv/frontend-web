# Estado atual — Portal de Campanhas
Atualizado em 2026-12-06. Fonte de navegação documental: [docs/README](README.md). Histórico anterior em [snapshot arquivado](archive/PROJECT_STATE-2026-12-06.md).

## Funcionamento vigente
- React Router com rotas protegidas, 404 e páginas internas sob demanda; Home tem cabeçalho próprio. Papéis vêm da sessão, sem gestor padrão.
- Login JWT usa services/api e VITE_API_BASE_URL; VITE_USE_MOCK seleciona MSW em desenvolvimento. Logout local; não há auth/me ou logout remoto.
- Home/gerenciamento consultam a rede da sessão. Campanhas reais usam Guid e status da API; edição somente em rascunho, duplicação fora dele.
- Analista submete; gestor aprova/reprova; ambos pausam ativa e encerram ativa/pausada, com confirmação e feedback. Sem reativação.
- Wizard tem seis etapas: informações, benefícios/quantidade, regras/público, onde vale, uso do voucher e revisão. Salva rascunho na API com retomada de gravação parcial.
- Desconto único; validade em dias; escopo/canais e uso no resgate seguem os DTOs atuais. Público enviado como AllCustomers; condições cumulativas (E).
- Lote seleciona grupos cadastrados e grava vínculos; não importa CSV nem emite vouchers pelo portal. Revisão avisa a emissão no início da vigência pelo backend.
- Vouchers/histórico, Relatórios e Auditoria consultam API com rede. Sem rede autenticada mostram estado explícito; testes isolados podem usar repositório local.
- Cadastros, aplicações satélite e grupos são restritos ao administrador. Segredos de aplicações só são revelados na criação/rotação.
- Serviços de campanhas separados por responsabilidade; helpers compartilhados de CSV, Guid, objetos e erros. Catálogo de lojas tem cache de 30s por rede/sessão e até quatro consultas simultâneas.
- Login usa CSS semântico/tokens; fonte auxiliar ampliada. Inline de ProtectedRoute e Aplicações foi substituído por classes.

## Validação e processo
- npm run verify executa tipos, lint sem avisos e testes; npm run build gera produção. Validação atual: 545 testes/59 arquivos, tipos, lint e build aprovados na US-050.
- CI executa auditoria de produção, verify e build. Hooks locais são instalados explicitamente; falha técnica bloqueia, ausência de mudança documental apenas avisa (US-050 concluída).
- agents.md é a única fonte de instruções. Índices de [specs](specs/README.md) e [código](CODE_MAP.md) são gerados; arquivos históricos não definem o comportamento atual.

## Pendências e limites reais
- F-22: eliminar o N+1 inicial exige endpoint de lojas por rede no backend; o front já limita concorrência/cache.
- Teto monetário percentual, múltiplas restrições e outros dados sem DTO não são descartados silenciosamente: envio é bloqueado ou exibido com aviso conforme o contrato.
- Configurações que a edição não representa mantêm avisos antes de substituir; evoluir a UX/DTO conforme futuras tasks.
- Público Restricted e tags dependem de evolução acordada; não simular filtros ou funcionalidades ignoradas pela API.
- Revisão visual desktop/mobile do login US-049 pendente: host do navegador indisponível; testes/build não comprovam equivalência visual.
- Cadastros contra API real ainda precisam da conferência manual documentada; testes HTTP usam MSW.
- ESLint 9 mantido por compatibilidade do plugin a11y; migração depende de suporte. Alerta ws transitivo de desenvolvimento documentado em [lint](FRONTEND_LINT.md); auditoria de produção sem alertas na US-048.
- Regra CSS .campaign-change sem uso continua para limpeza futura; não alterada no bloco documental.

## Último bloco
- US-050 / F-26 e F-27: reconciliação documental e hooks concluídos; sem alteração em telas, backend ou configuração Git local.
- US-028, US-038 e nome na sessão reconciliados com código/testes e concluídos; versões substituídas arquivadas. Índice de specs registra os IDs canônicos.
- Próximas mudanças devem atualizar fatos/pendências relevantes, sem acrescentar diário a este arquivo. Consultar detalhes na spec e no PR.
