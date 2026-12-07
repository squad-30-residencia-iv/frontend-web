# Documentação vigente

Comece pelo [estado atual](PROJECT_STATE.md), [guia de agentes](../agents.md) e [índice de specs](specs/README.md). O [inventário gerado do código](CODE_MAP.md) lista rotas e chamadas HTTP; contratos e parâmetros estão nos serviços/schemas indicados, não neste inventário.

## Guias atuais
- [Rotas e guards](ROUTING.md), [módulos e helpers](FRONTEND_MODULES.md), [lint e CI](FRONTEND_LINT.md).
- [Cabeçalhos de segurança e deploy na Vercel](VERCEL_SECURITY.md).
- [Login e estilos](LOGIN_SESSION.md), [Home](HOME.md), [ciclo de campanhas](CAMPAIGN_WORKFLOW.md).
- [Integração de campanhas](CAMPAIGN_API_INTEGRATION.md), [lote por grupos](CAMPAIGN_BATCH_GROUPS.md), [uso no resgate](CAMPAIGN_REDEMPTION.md).
- [Relatórios](REPORTS.md), [Auditoria](AUDIT.md), [detalhes da operação](AUDIT_OPERATION_DETAILS.md), [Vouchers](VOUCHER_LOOKUP.md) e [histórico](VOUCHER_HISTORY.md).
- [Aplicações satélite](APPLICATIONS.md), [componentes compartilhados](UI_COMPONENTS.md), [carregamento e catálogo](PERFORMANCE.md).

Os demais guias de implementação e specs concluídas registram etapas anteriores. Quando houver diferença, consulte estado vigente, spec mais recente da funcionalidade e código. Arquivados não representam pendências abertas.

## Manutenção
Use npm run docs:generate após mudar rotas, serviços ou posição/ID de specs; npm run docs:check valida os índices e links de entrada. IDs com sufixos A/B/C distinguem números históricos repetidos sem renomear os arquivos antigos. Novas specs usam número ainda não reservado.

PROJECT_STATE contém somente situação atual e pendências, até 60 linhas; evidências e detalhes ficam na spec/PR. O [snapshot anterior](archive/PROJECT_STATE-2026-12-06.md) preserva o diário sem continuar acumulando-o na memória operacional.

Hooks locais são opcionais e explícitos (npm run hooks:install); verify continua bloqueante, aviso documental não. Veja o [README do projeto](../README.md).
