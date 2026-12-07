# Especificacao Tecnica: US-045 - Sessao por cookie (F-01, F-12, F-14)

> Status: Completed
> Historia de Usuario Relacionada: auditoria Grupo 1 / GH-080
> Responsavel: Danilo Araujo
> Data: 2026-12-06

---

## 1. Contexto & Regras de Negocio

A API ja devolve cookie `vc_session` sem `token` no JSON. O portal ainda grava JWT no `localStorage` e nao chama logout.

- Login: corpo `{ expiresIn, message, profile }`. Guardar perfil e instante de expiracao. Sem JWT no storage.
- Chamadas: `withCredentials` e `X-Requested-With: XMLHttpRequest`. Sem Bearer local.
- Sair: `POST /api/v1/auth/logout`; limpar local mesmo se a API falhar.
- Expiracao: timer ate `expiresAt`; toast "Sessao expirada" e volta ao login.
- Sessao antiga com `portal:auth:token` e sem `expiresAt` e descartada no boot.

Estados: login erro 401 como hoje; 401 em rota privada redireciona ao login.

Fora: `GET /auth/me`, rascunho de campanha no `localStorage`.

---

## 2. Contratos de Dados (Interfaces TypeScript / Schemas)

```typescript
export interface LoginResponse {
  expiresIn: number
  message: string
  profile: UserProfile
}

export interface EstablishedSession {
  expiresIn: number
  user: AuthUser
}
```

---

## 3. Integração com a API Backend

- `POST /api/v1/auth/login` (anonimo): 200 cookie + perfil; 401 credenciais.
- `POST /api/v1/auth/logout` (cookie + CSRF): 204.
- Demais rotas autenticadas pelo cookie.

---

## 4. Checklist de Implementação

- [x] 1. Tipos, axios, storage sem JWT
- [x] 2. AuthContext: logout na API, timer, 401
- [x] 3. MSW e testes de sessao
- [x] 4. `npm run verify` e `npm run build`

---

## 5. Casos de Teste Essenciais

- [x] Login nao grava `portal:auth:token`
- [x] Logout chama a API e limpa o perfil
- [x] Sessao expirada no storage nao autentica
