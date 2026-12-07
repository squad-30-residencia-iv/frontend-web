# Detalhes da operação

`/auditoria/:operationId` mantém Auditoria ativa e carrega o evento pelo ID. Na sessão autenticada, usa o mesmo serviço da listagem (`GET /api/v1/audit-entries/{id}`); testes isolados podem usar o repositório local. ID inexistente mostra estado não encontrado com retorno; erro permite tentar novamente.

A tela apresenta metadados, alterações antes/depois e justificativa. Motivo de bloqueio, alertas ou falha técnica são exibidos apenas quando disponíveis nos dados do evento. Não há uma segunda coleção independente de mocks.

Exportar evento usa somente a operação atual. Voltar, breadcrumb e histórico preservam filtros/página da Auditoria por estado de navegação validado. A implementação usa os helpers do React Router, sem resolvedor manual no App.

Fontes: [página](../src/pages/AuditOperationDetailsPage.tsx), [serviço](../src/services/audit.ts), [Auditoria](AUDIT.md), [rotas](ROUTING.md) e [specs](specs/README.md).
