# Inventário do código

Gerado por `npm run docs:generate`; não é um contrato de API. Consultas, parâmetros e validação permanecem nos serviços e schemas. Expressões dinâmicas são mostradas como no código, sem inventar endpoints.

## Rotas

Fonte: [routes.tsx](../src/navigation/routes.tsx). Guards, papéis e carregamento: [ROUTING.md](ROUTING.md).

- `/`
- `/login`
- `/home`
- `/campanhas`
- `/campanhas/nova`
- `/campanhas/:campaignId`
- `/campanhas/:campaignId/editar`
- `/vouchers`
- `/vouchers/:voucherId/historico`
- `/auditoria`
- `/auditoria/:operationId`
- `/relatorios`
- `/cadastros`
- `/grupos`
- `/aplicacoes`
- `*`

## Chamadas HTTP nos serviços

| Método | URL ou expressão no código | Fonte |
| --- | --- | --- |
| DELETE | ${resourcePaths[entity]}/${encodeURIComponent(id)} | [src/services/registry.ts](../src/services/registry.ts) |
| DELETE | /api/v1/customer-groups/${encodeURIComponent(id)} | [src/services/customerGroups.ts](../src/services/customerGroups.ts) |
| GET | '/api/v1/audit-entries' | [src/services/audit.ts](../src/services/audit.ts) |
| GET | '/api/v1/campaigns' | [src/services/campaigns/api.ts](../src/services/campaigns/api.ts) |
| GET | '/api/v1/campaigns' | [src/services/campaigns/api.ts](../src/services/campaigns/api.ts) |
| GET | '/api/v1/customer-groups' | [src/services/customerGroups.ts](../src/services/customerGroups.ts) |
| GET | '/api/v1/establishments' | [src/services/catalog.ts](../src/services/catalog.ts) |
| GET | '/api/v1/regions' | [src/services/catalog.ts](../src/services/catalog.ts) |
| GET | '/api/v1/reports/catalog' | [src/services/reports.ts](../src/services/reports.ts) |
| GET | '/api/v1/reports/overview' | [src/services/reports.ts](../src/services/reports.ts) |
| GET | '/api/v1/satellite/apps' | [src/services/satellite.ts](../src/services/satellite.ts) |
| GET | '/api/v1/vouchers' | [src/services/campaigns/api.ts](../src/services/campaigns/api.ts) |
| GET | '/api/v1/vouchers' | [src/services/vouchers.ts](../src/services/vouchers.ts) |
| GET | /api/v1/audit-entries/${encodeURIComponent(operationId)} | [src/services/audit.ts](../src/services/audit.ts) |
| GET | /api/v1/campaigns/${encodeURIComponent(id)} | [src/services/campaigns/api.ts](../src/services/campaigns/api.ts) |
| GET | /api/v1/campaigns/${encodeURIComponent(id)} | [src/services/campaigns/api.ts](../src/services/campaigns/api.ts) |
| GET | /api/v1/customer-groups/${id}/members | [src/services/customerGroups.ts](../src/services/customerGroups.ts) |
| GET | /api/v1/vouchers/${encodeURIComponent(voucherId)} | [src/services/vouchers.ts](../src/services/vouchers.ts) |
| GET | resourcePaths[entity] | [src/services/registry.ts](../src/services/registry.ts) |
| GET | url | [src/services/catalog.ts](../src/services/catalog.ts) |
| PATCH | /api/v1/satellite/apps/${encodeURIComponent(appId)}/deactivate | [src/services/satellite.ts](../src/services/satellite.ts) |
| POST | ${resourcePaths.product}/import | [src/services/registry.ts](../src/services/registry.ts) |
| POST | ${resourcePaths.store}/import | [src/services/registry.ts](../src/services/registry.ts) |
| POST | '/api/v1/auth/login' | [src/services/auth.ts](../src/services/auth.ts) |
| POST | '/api/v1/campaigns' | [src/services/campaigns/api.ts](../src/services/campaigns/api.ts) |
| POST | '/api/v1/customer-groups' | [src/services/customerGroups.ts](../src/services/customerGroups.ts) |
| POST | '/api/v1/customer-groups/preview' | [src/services/customerGroups.ts](../src/services/customerGroups.ts) |
| POST | '/api/v1/satellite/apps' | [src/services/satellite.ts](../src/services/satellite.ts) |
| POST | /api/v1/campaigns/${encodeURIComponent(id)}/${action} | [src/services/campaigns/api.ts](../src/services/campaigns/api.ts) |
| POST | /api/v1/campaigns/${encodeURIComponent(id)}/duplicate | [src/services/campaigns/api.ts](../src/services/campaigns/api.ts) |
| POST | /api/v1/satellite/apps/${encodeURIComponent(appId)}/rotate-secret | [src/services/satellite.ts](../src/services/satellite.ts) |
| POST | resourcePaths[entity] | [src/services/registry.ts](../src/services/registry.ts) |
| PUT | ${resourcePaths[entity]}/${encodeURIComponent(id)} | [src/services/registry.ts](../src/services/registry.ts) |
| PUT | /api/v1/campaigns/${encodeURIComponent(id)} | [src/services/campaigns/api.ts](../src/services/campaigns/api.ts) |
| PUT | /api/v1/campaigns/${encodeURIComponent(id)}/audience | [src/services/campaigns/api.ts](../src/services/campaigns/api.ts) |
| PUT | /api/v1/campaigns/${encodeURIComponent(id)}/conditions | [src/services/campaigns/api.ts](../src/services/campaigns/api.ts) |
| PUT | /api/v1/campaigns/${encodeURIComponent(id)}/customer-groups | [src/services/campaigns/api.ts](../src/services/campaigns/api.ts) |
| PUT | /api/v1/campaigns/${encodeURIComponent(id)}/items | [src/services/campaigns/api.ts](../src/services/campaigns/api.ts) |
| PUT | /api/v1/campaigns/${encodeURIComponent(id)}/quantities | [src/services/campaigns/api.ts](../src/services/campaigns/api.ts) |
| PUT | /api/v1/campaigns/${encodeURIComponent(id)}/redemption-targets | [src/services/campaigns/api.ts](../src/services/campaigns/api.ts) |
| PUT | /api/v1/campaigns/${encodeURIComponent(id)}/redemption-windows | [src/services/campaigns/api.ts](../src/services/campaigns/api.ts) |
| PUT | /api/v1/campaigns/${encodeURIComponent(id)}/scopes | [src/services/campaigns/api.ts](../src/services/campaigns/api.ts) |
| PUT | /api/v1/campaigns/${encodeURIComponent(id)}/usage-restrictions | [src/services/campaigns/api.ts](../src/services/campaigns/api.ts) |
| PUT | /api/v1/campaigns/${encodeURIComponent(id)}/voucher-validity | [src/services/campaigns/api.ts](../src/services/campaigns/api.ts) |
| PUT | /api/v1/customer-groups/${encodeURIComponent(id)} | [src/services/customerGroups.ts](../src/services/customerGroups.ts) |
| PUT | /api/v1/customer-groups/${encodeURIComponent(id)}/members | [src/services/customerGroups.ts](../src/services/customerGroups.ts) |
