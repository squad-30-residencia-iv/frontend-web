# US-045 — Login e identidade da sessão (F-13, F-15 e F-20)

## Escopo aprovado
Próximo grupo da auditoria, na branch `feat/ajustes-auditoria-front`, inicialmente limpa. Relatório `Downloads/squad-30__frontend-web.md` lido antes das alterações. Preservar roteamento e code-splitting das US-043/044, contrato de login, papéis e regras do ciclo de campanhas.

## Contratos e decisões
- F-13: um helper `safeInternalPath` compartilhado por LoginPage e AuthContext. Aceitar somente caminhos internos absolutos da aplicação, preservar query/hash, validar origem com URL e recusar controles, barras invertidas, destinos externos/protocolos e caminhos de login que se redirecionam para si mesmos. Fallback `/home`, sem lançar exceção por entrada malformada.
- Capturar o destino antes do login assíncrono; quem já tem sessão usa a mesma regra. Evitar que a segunda avaliação após autenticar substitua o destino por `/home` ou repita navegação.
- F-15: remover currentUser do código de produção. Sem sessão, sidebar identifica ausência de sessão/perfil e Home usa saudação neutra. Papel de CampaignDetailsPage e CampaignActionsMenu obrigatório, aceitando null; null/ausência em runtime não autoriza ações. Testes que exercitam gestor passam o papel explicitamente.
- F-20: handlers de LoginPage recebem string, conforme TextField/HeroUI. Refs nos inputs nativos via inputProps; foco do primeiro campo inválido restrito ao formulário. Manter limpeza de erros, estado pendente e prevenção de envio duplicado.
- Não incluir F-12/expiração, F-14/logout remoto, F-23/CSS, mudança de API/backend ou instalação de dependências.

## Checklist
- [x] Helper único e validação de redirecionamento nos dois fluxos de login.
- [x] Sem identidade/gestor demonstrativos como default; papel explícito e comportamento fechado.
- [x] Handlers tipados e refs de foco, sem querySelector global no login.
- [x] Testes de destinos válidos/maliciosos, sessão, foco, permissões e regressões.
- [x] npm run verify e npm run build aprovados.
- [x] Spec, docs e PROJECT_STATE atualizados; commit e PR prontos, sem executá-los.

## Validação e arquivos

npm run verify: 509 testes em 53 arquivos aprovados; npm run build aprovado. Após acrescentar dois cenários de sessão já autenticada, execução focada de LoginPage: 10 testes aprovados. Total atual: 511 casos (509 na suíte completa e 2 novos confirmados na execução focada). Nenhuma alteração no backend, commit ou push.

Produção: navigation/safeRedirect.ts, navigation/routes.tsx, contexts/AuthContext.tsx, pages/LoginPage.tsx, pages/HomePage.tsx, pages/CampaignDetailsPage.tsx, components/home/HomeGreeting.tsx, components/layout/PortalLayout.tsx, components/campaigns/CampaignActionsMenu.tsx e types/user.ts. Removido data/currentUser.ts. Testes de redirecionamento, login, layout, Home, criação e detalhes atualizados. Documentação: LOGIN_SESSION.md, PROJECT_STATE.md e agents.md.
