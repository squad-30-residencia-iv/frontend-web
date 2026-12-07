# Especificacao Tecnica: US-044 - MSW fora do bundle de producao (F-25)

> Status: Completed
> Historia de Usuario Relacionada: auditoria F-25, Grupo 2 / GH-081 fatia 5
> Responsavel: Danilo Araujo
> Data: 2026-12-06

---

## 1. Contexto & Regras de Negocio

O mock do MSW so pode existir no desenvolvimento com `VITE_USE_MOCK=true`. O build de producao nao leva `enableMocking`, `msw/browser` nem `public/mockServiceWorker.js`. As senhas dos mocks (`@portal.dev`) ja sao distintas das de `Auth:MockUsers`. Sem mudanca de tela.

HMAC, CSP do host e cadastro de gestor ficam fora.

---

## 2. Contratos de Dados (Interfaces TypeScript / Schemas)

Nenhum contrato de API. Flag existente: `import.meta.env.DEV` e `VITE_USE_MOCK`.

---

## 3. Integração com a API Backend

Inalterada. Com mock desligado o portal continua em `VITE_API_BASE_URL`.

---

## 4. Checklist de Implementação

- [x] 1. `main.tsx` importa `enableMocking` so em DEV + `VITE_USE_MOCK=true`
- [x] 2. Build de producao nao copia `mockServiceWorker.js`
- [x] 3. Script e CI recusam `msw` / senhas de mock / o worker no `dist`
- [x] 4. `npm run typecheck` e `npm run build`

---

## 5. Casos de Teste Essenciais

- [x] `vite build` sem `dist/mockServiceWorker.js`
- [x] `npm run check:prod-bundle` falha se o worker ou `Analista@123` estiver no `dist`
- [x] Typecheck ok
