# Auditoria

A rota `/auditoria` usa PortalLayout com Auditoria ativa, PageHeader e exportação do histórico filtrado. Cards resumem os registros carregados; busca, operação, responsável, período e paginação são aplicados localmente sobre a fonte consultada.

Na sessão com rede, `services/audit.ts` consulta `/api/v1/audit-entries?networkId=`. Sem rede autenticada, mostra estado explícito sem dados inventados. O repositório local permanece para testes isolados. Eventos e payloads são convertidos pelo serviço; motivos, alterações, alertas e falhas aparecem quando retornados, não como números operacionais fictícios.

O menu Ver detalhes navega para `/auditoria/:operationId`; não abre o modal antigo. Exportação usa os filtros aplicados, UTF-8/BOM e o helper compartilhado de CSV. Loading, vazio, erro com nova tentativa e sucesso mantêm a estrutura da página.

Fontes: [AuditPage](../src/pages/AuditPage.tsx), [serviço](../src/services/audit.ts), [detalhes](AUDIT_OPERATION_DETAILS.md), [rotas](ROUTING.md) e [specs](specs/README.md). As contagens fixas das primeiras specs eram referências de mock, não indicadores de produção.
