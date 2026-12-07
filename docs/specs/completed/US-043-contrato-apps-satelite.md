# Especificacao Tecnica: US-043 - Contrato das apps satelite e 404 por id

> Status: Completed
> Historia de Usuario Relacionada: GH-095 QUA-07 e PA-2 (SEC-14)
> Responsavel: Danilo Araujo
> Data: 2026-12-06

---

## 1. Contexto & Regras de Negocio

A API deixa de enviar `active` e `newSecret`. O JSON da app traz `isActive`; criacao e rotacao trazem `clientSecret`. O servico do portal traduz `isActive` para `active` na tela `/aplicacoes`. Corpo sem boolean e recusado.

Pause e encerrar campanha de outra rede pelo id da URL passam a 404 `NOT_FOUND` nos mocks, como a API (SEC-14 tipo A). Rede informada na query (`GET /vouchers?networkId=`) continua 403 (tipo C). Papel errado continua 403 `AUTH_FORBIDDEN_ROLE`.

Estados da tela de aplicacoes nao mudam (loading, vazio, sucesso, erro).

---

## 2. Contratos de Dados (Interfaces TypeScript / Schemas)

A UI mantem `SatelliteApp.active`. O parse le `isActive` do JSON:

```typescript
export interface SatelliteApp {
  id: string
  name: string
  clientId: string
  networkId: string
  scopes: readonly SatelliteScope[]
  active: boolean
  createdAt: string
}
```

---

## 3. Integração com a API Backend

- GET/POST `/api/v1/satellite/apps`, PATCH `.../deactivate`, POST `.../rotate-secret`
- App: `isActive`; criacao: `{ app, clientSecret }`; rotacao: `{ clientSecret }`
- Pause/end de campanha cujo id e de outra rede: 404 `NOT_FOUND`

---

## 4. Checklist de Implementação

- [x] 1. Parser em `services/satellite.ts`
- [x] 2. Mocks HTTP com `isActive`, sem `newSecret`
- [x] 3. Pause/end de outra rede: 404; teste de ciclo
- [x] 4. Testes do servico
- [x] 5. Testes do servico e do ciclo (SEC-14) aprovados (`npm run typecheck` ok)

---

## 5. Casos de Teste Essenciais

- [x] Lista, criacao e inativacao leem `isActive` e expõem `active`
- [x] Rotacao so usa `clientSecret`
- [x] Analista de outra rede em pause recebe 404, nao 403 de escopo
