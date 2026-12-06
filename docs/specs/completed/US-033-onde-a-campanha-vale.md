# Especificacao Tecnica: US-033B - Onde a campanha vale (clareza do escopo)

> Status: Completed
> Historia de Usuario Relacionada: frontend-web#60 — Escopo mais claro: "onde a campanha vale" (front)
> Responsavel: @julianaivo
> Data: 2026-11-29

---

## 1. Contexto & Regras de Negocio

O fluxo e o `PUT /scopes` ja funcionam (US-008, US-021). A tela grava certo, mas explica mal: a etapa 4 chama-se "Escopo Organizacional", mostra "Toda a rede" e "Lojas especificas" lado a lado sem dizer que sao exclusivos, e a revisao e o detalhe achatam tudo em uma linha de locais e outra de canais. Com Loja Centro (so Fisico) e Loja Online (so Virtual), a revisao mostra "Canais: Fisico, Virtual" como se as duas lojas tivessem os dois.

So frontend. Tres lugares: etapa 4 do assistente (`CampaignScopeForm`), revisao (bloco da etapa 4) e detalhe da campanha (bloco de escopo).

Regras que a tela precisa explicar (nao mudam):

- Dois modos exclusivos: **toda a rede** (qualquer loja, nos canais marcados) ou **lojas especificas** (so as lojas escolhidas).
- Varias lojas = uniao: a campanha vale em todas elas.
- Cada loja recebe so os canais marcados que ela opera (`storeScopeChannels`).
- Fisico = caixa (PDV) da loja. Virtual = site ou app.

Decisoes:

- D1. Textos sem jargao de API. Somem "Escopo Organizacional", "escopo", "scopes", "Physical", "establishmentId" da etapa 4, da revisao e do detalhe. Titulo da etapa e dos blocos: **Onde a campanha vale**. Stepper: **Onde vale**. Resumo lateral: **Onde a campanha vale**. As mensagens de duplicar/editar que citam "escopo" passam a dizer "onde a campanha vale".
- D2. O modo vira dois radios ("Toda a rede" / "Lojas especificas") no lugar do checkbox, para mostrar que um exclui o outro. Os dois paineis continuam visiveis e as escolhas do modo nao marcado continuam guardadas (regra da US-008). Adicionar loja continua selecionando "Lojas especificas".
- D3. Hierarquia em arvore/lista, sem mapa: Rede → Regiao → Loja → Canal. A tela ja pede `GET /regions` para listar lojas; o nome da regiao passa a ficar no `CampaignStore` (`regionName`, opcional). Sem regiao (catalogo local), a arvore fica Rede → Loja → Canal. Nao se escolhe regiao.
- D4. Revisao e detalhe listam uma linha por local, com o canal ao lado: `001 — Loja Centro: Fisico`, `003 — Loja Online: Virtual`; no modo rede, `Toda a rede: Fisico e Virtual`. Loja que nao opera nenhum canal marcado aparece com "nenhum canal marcado que a loja opera".
- D5. No detalhe, "Combinacao das regras" (mock local) sai do bloco de locais e vai para "Regras e publico".
- Fora: listagem de gerenciamento (coluna "Escopo organizacional"), endpoint, contrato, selecao por regiao, mapa, grupo de lojas.

Estados da arvore: sem locais ou sem canais, a pre-visualizacao mostra a dica "Escolha os locais e os canais para ver onde a campanha vale.".

---

## 2. Contratos de Dados (Interfaces TypeScript / Schemas)

`CampaignDraft['scope']` e o corpo do `PUT /scopes` nao mudam.

```typescript
// data/campaignScope.ts
export interface CampaignStore {
  id: string
  code: string
  name: string
  channels?: CampaignChannel[]
  /** Nome da regiao, quando o catalogo veio da API. */
  regionName?: string
}

export interface CampaignScopeLine {
  location: string // "Toda a rede" | "001 — Loja Centro"
  channels: string // "Fisico e Virtual" | "Fisico"
}

export interface CampaignScopeTreeStore {
  id: string
  label: string
  channels: CampaignChannel[]        // canais que a loja recebe
  missingChannels: CampaignChannel[] // marcados que a loja nao opera
}

export interface CampaignScopeTreeRegion {
  name: string | null // null = sem regiao conhecida
  stores: CampaignScopeTreeStore[]
}

export type CampaignScopeTree =
  | { mode: 'network'; channels: CampaignChannel[] }
  | { mode: 'stores'; regions: CampaignScopeTreeRegion[] }

export function campaignScopeLines(scope: CampaignDraft['scope'], stores?: readonly CampaignStore[]): CampaignScopeLine[]
export function campaignScopeTree(scope: CampaignDraft['scope'], stores?: readonly CampaignStore[]): CampaignScopeTree

// services/campaigns.ts (detalhe da API)
function apiScopeLines(scopes: readonly ApiCampaignScope[] | undefined): CampaignScopeLine[]
```

---

## 3. Integração com a API Backend

Sem chamada nova e sem mudar corpo. Leituras ja existentes:

- `GET /api/v1/regions?networkId=` — `name` da regiao passa a ser guardado no `CampaignStore`.
- `GET /api/v1/campaigns/{id}` — `scopes[]` (`regionId`, `establishmentId`, `name`, `code`, `channels`) vira uma linha por local no detalhe.
- `PUT /api/v1/campaigns/{id}/scopes` — inalterado (`scopeBody`).

---

## 4. Checklist de Implementação

- [x] 1. Tipos: `regionName`, `CampaignScopeLine`, `CampaignScopeTree` e as funções de montagem em `data/campaignScope.ts`
- [x] 2. `fetchNetworkStores` guarda o nome da regiao
- [x] 3. `CampaignScopeForm`: novos textos, radios de modo, explicacao de canais e da uniao, arvore de pre-visualizacao
- [x] 4. Revisao: bloco "Onde a campanha vale" com uma linha por local
- [x] 5. Detalhe (API e mock local): uma linha por local; "Combinacao das regras" em Regras e publico
- [x] 6. Stepper, resumo e mensagens sem "escopo"
- [x] 7. Testes atualizados e novos; `npm run verify`
- [x] 8. Docs: `CAMPAIGN_SCOPE.md`, `PROJECT_STATE.md`

---

## 5. Casos de Teste Essenciais

- [x] Etapa 4 mostra "Onde a campanha vale", os radios "Toda a rede" e "Lojas especificas" e a explicacao de Fisico/Virtual; nenhum texto "Escopo".
- [x] Toda a rede so Fisico: arvore e revisao mostram "Toda a rede" com "Fisico".
- [x] Loja Centro (so Fisico) + Loja Online (so Virtual) com os dois canais marcados: revisao tem duas linhas, Centro: Fisico e Online: Virtual; arvore avisa o canal que cada loja nao opera.
- [x] Lojas com `regionName` aparecem agrupadas pela regiao na arvore; sem regiao, direto sob a rede.
- [x] Detalhe de um Guid com duas lojas e canais diferentes mostra duas linhas, cada uma com o canal certo.
- [x] Alternar o modo nao apaga as escolhas do outro (regressao da US-008).
- [x] O corpo do `PUT /scopes` continua o mesmo (regressao da US-021).

---

## 6. Resultado

- `npm run verify`: 44 arquivos, 427 testes, verde. `npm run build` verde (aviso de chunk acima de 500 kB, o de sempre).
- Testes novos: `CampaignScopeForm.test.tsx` (copy, modos, previa), `campaignScope.test.ts` (linhas e arvore, regiao) e `campaigns.test.ts` (`apiScopeLines` no detalhe). Testes antigos so trocaram textos e o checkbox "Toda a rede" por radio.
- Sem conferencia visual no navegador nesta sessao.
- Fora desta entrega: a coluna "Escopo organizacional" da listagem de gerenciamento.

Arquivos:

- Criados: `src/components/campaigns/create/CampaignScopeForm.test.tsx`, esta spec.
- Modificados: `data/campaignScope.ts`, `services/catalog.ts`, `CampaignScopeForm.tsx/.css`, `data/campaignReview.ts`, `CampaignReview.tsx`, `services/campaigns.ts`, `data/campaignDetails.ts`, `CampaignDetailsPage.tsx`, `CreateCampaignPage.tsx`, `DuplicateCampaignDialog.tsx` e os testes correspondentes.

Commit sugerido (nao feito, a pedido): `feat(campaigns): explica onde a campanha vale na criacao, revisao e detalhe (#60)`
