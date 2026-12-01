# Especificacao Tecnica: US-039 - Rota protegida fechada e id da campanha na URL

> Status: Completed
> Historia de Usuario Relacionada: frontend-web#61 (Higiene mínima do assistente), itens F-08 e F-03 da auditoria
> Responsavel: Gabriel Torres
> Data: 2026-11-30

---

## 1. Contexto & Regras de Negocio

Fatia 3 da fila da auditoria alinhada pelo squad em 2026-11-30 ("superfície HTTP e deploy"). No front, entram só F-08 e F-03; o resto da issue #61 (filtro do período, arquivo `tatus --short`) fica para depois.

### F-08: `ProtectedRoute` fechada por padrão

- Hoje, fora de um `AuthProvider`, a rota mostra a página (fail-open) e o `useEffect` vem depois de um `return`, o que viola as regras dos hooks do React.
- Passa a ser: todos os hooks no topo; sem `AuthProvider`, **não renderiza** a página. Com o provider, o comportamento continua: carregando ou sem sessão → nada na tela e redireciona para `/login?from=...`; papel fora de `allowedRoles` → "Acesso não autorizado".
- Os testes que renderizavam o `App` sem provider dependiam disso para ver as páginas no modo de demonstração (sem sessão, dados locais). Com sessão, as mesmas páginas leem a API, que já tem testes próprios. A decisão foi separar no `App` a tabela de rotas (`resolveRoute`) da guarda: o `App` aplica a `ProtectedRoute` a toda página não pública, e esses testes renderizam a mesma tabela sem a guarda (`src/test/routes.tsx`, só de teste). A guarda tem testes próprios. Nada volta ao fail-open no portal.

### F-03: id da campanha na URL

- `/campanhas/:id` e `/campanhas/:id/editar` só aceitam um Guid. Qualquer outro segmento mostra "Campanha não encontrada" **sem chamar a API**.
- A listagem real só tem campanhas da API, com ids Guid. Os dados locais de demonstração (ids `1` a `5`) continuam só para os testes de componente da página de detalhes, que a recebem por propriedade.
- Todo id interpolado numa URL da API passa por `encodeURIComponent` (campanhas, grupos de clientes, cadastros, aplicações satélites, vouchers e auditoria). Um id vindo da barra de endereço não consegue trocar o caminho da chamada.

Estados de tela: a página "Campanha não encontrada" é a mesma da página de detalhes (título, trilha e botão "Voltar para campanhas").

---

## 2. Contratos de Dados (Interfaces TypeScript / Schemas)

```typescript
export interface ProtectedRouteProps {
  children: ReactNode
  allowedRoles?: readonly UserRole[]
}

/** Página de campanha inexistente ou com endereço inválido, sem chamada à API. */
export function CampaignNotFoundPage(props: { title?: string }): JSX.Element
```

`isCampaignGuid(value)` (já existe em `services/campaigns.ts`) decide a rota.

---

## 3. Integração com a API Backend

Sem rota nova. As chamadas com id na URL passam a codificá-lo, por exemplo `GET /api/v1/campaigns/${encodeURIComponent(id)}`. Com segmento inválido em `/campanhas/...`, nenhuma chamada é feita.

---

## 4. Checklist de Implementação

- [x] 1. `ProtectedRoute` com hooks no topo e fechada sem provider
- [x] 2. `CampaignNotFoundPage` e a checagem de Guid nas duas rotas de campanha do `App`
- [x] 3. `encodeURIComponent` nos ids das URLs da API
- [x] 4. Testes: rota protegida, Guid inválido sem chamada, id codificado; ajustar os testes que renderizavam o `App` sem provider
- [x] 5. `npm run verify`

---

## 5. Casos de Teste Essenciais

- [x] Sem `AuthProvider`, a `ProtectedRoute` não mostra a página.
- [x] Com provider e sem sessão, não mostra a página e redireciona para o login com `from`.
- [x] Com sessão e papel fora de `allowedRoles`, mostra "Acesso não autorizado".
- [x] `/campanhas/abc` e `/campanhas/abc/editar` mostram "Campanha não encontrada" sem nenhuma chamada à API.
- [x] Um Guid em `/campanhas/:id` continua carregando a campanha da API.
- [x] Um id com caractere especial chega codificado na URL da API.

Testes em `components/auth/ProtectedRoute.test.tsx`, `App.test.tsx` (rotas de campanha com e sem Guid, sem chamada à API) e `services/campaigns.test.ts` (id codificado). `CampaignDetailsPage.test.tsx`: `/campanhas/3` passa a mostrar "não encontrada". Helpers de teste: `src/test/session.ts` (sessão de demonstração) e `src/test/routes.tsx` (rotas sem a guarda).

**Validação (2026-11-30):** `npm run verify` com 47 arquivos e 454 testes.
