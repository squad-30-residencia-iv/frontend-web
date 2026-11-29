# Especificacao Tecnica: US-034 - Restricoes no resgate (uso do voucher)

> Status: Completed
> Historia de Usuario Relacionada: frontend-web#59 — Etapa de restricoes no resgate (front)
> Responsavel: @julianaivo
> Data: 2026-11-29

---

## 1. Contexto & Regras de Negocio

O analista ja configura como o cliente **ganha** o voucher. Esta entrega deixa ele configurar como o cliente **usa** o voucher depois, numa etapa nova do assistente, como o cliente pediu. O backend ja tem tudo (backend-api GH-070): `PUT /redemption-targets`, `PUT /redemption-windows` e o `GET` da campanha devolve `redemptionTargets` e `redemptionWindows`. O PDV ja aplica alvo, janela e faixa de valor. So portal.

Hoje a etapa 3 ("Regras e publico") mistura duas coisas com nomes parecidos:

- **Condicao** = o que a compra precisa ter para **gerar** o voucher → `PUT /conditions`.
- **Restricao de valor** = faixa da compra para **usar** o voucher → `PUT /usage-restrictions` (o portal ja grava).

Regras:

- **Onde usar**: categorias e/ou produtos de uso. Lista vazia = os mesmos da concessao (etapa 2). Ate 1.000 alvos. Nao existe alvo "toda a compra" de resgate: para valer em qualquer item, deixar vazio e usar "valor total" na concessao.
- **Quando usar**: janelas com dias da semana + inicio/fim `HH:mm`. Lista vazia = qualquer dia e hora. Ate 14 janelas.
- Fim antes do inicio (ex.: 22:00–01:59) **e valido**: a janela vira a noite. Os dias marcados sao os dias em que a janela **comeca**. Sexta 22:00–01:59 vale sexta a noite e sabado ate 01:59; nao vale sexta 01:30. O front avisa, nao recusa.
- Horario no **fuso da rede**, nao no relogio do analista.
- A etapa nao e obrigatoria: sem preencher, a campanha sai com as listas vazias (comportamento de hoje) e a submissao nao exige nada.

Decisoes:

- D1. **Etapa nova "Uso do voucher"** (5), entre "Escopo e canais" (4) e "Revisao" (agora 6). Fica depois de "onde a campanha vale" e antes da revisao, sem renumerar as etapas 1 a 4.
- D2. **Alvos de resgate**: dois seletores multiplos, **Categorias** e **Produtos**, com o mesmo catalogo da etapa 2 (`GET /categories` e `GET /products` ativos). Podem ser usados juntos. Nesta entrega nao ha lista colada por codigo; o `PUT` vai por `categoryId`/`productId`.
- D3. **Janelas**: botao "Adicionar janela"; cada janela tem os sete dias (checkbox), inicio e fim (`type="time"`) e "Excluir janela". Ate 14 (o botao some no limite). Fim < inicio mostra "Esta janela passa da meia-noite e termina no dia seguinte." Validacao: ao menos um dia e horas `HH:mm` validas.
- D4. **Etapa 3 separa ganhar de usar**: o painel de condicoes passa a "Condicoes para ganhar o voucher" e o de restricoes a "Valor da compra para usar o voucher", com textos que dizem o que cada um faz. Nao se cria outro minimo: o de uso continua o `usage-restrictions`.
- D5. **Gravacao**: `saveCampaignDraft` chama `PUT /redemption-targets` e `PUT /redemption-windows` depois do `PUT /usage-restrictions`, sempre (lista vazia limpa o que havia).
- D6. **Reabrir rascunho**: `campaignToDraft` le `redemptionTargets` e `redemptionWindows`. Produto gravado so por codigo, sem `productId`, entra nos avisos ("sera removido ao salvar").
- D7. **Revisao e detalhe em texto humano**: "Onde usar" ("Mesmos produtos da concessao" / "Categorias: Mochilas · Produtos: 001 — Caneta") e "Quando usar" ("Qualquer dia e horario" / "Sabado e domingo, 08:00–12:00" / "Sexta, 22:00–01:59 (vira a noite)"). Dias seguidos de tres ou mais viram faixa ("Segunda a sexta"); os sete, "Todos os dias". No detalhe, o nome de categoria/produto vem do catalogo ativo, buscado so quando ha alvo de resgate; sem nome, mostra o codigo ou "item nao encontrado no catalogo".
- D8. Rascunho local: `draft.redemption` entra no `localStorage`; rascunho antigo sem o campo abre com as listas vazias.
- Fora: motor de resgate no front, PDV, contrato, obrigatoriedade.

Estados: listas vazias mostram o texto do padrao ("Vazio = mesmos produtos da concessao" / "Vazio = qualquer dia e horario"). Catalogo carregando ou com erro segue o mesmo tratamento da etapa 2.

---

## 2. Contratos de Dados (Interfaces TypeScript / Schemas)

```typescript
// types/campaign.ts
export type CampaignWeekday = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday'

export interface CampaignRedemptionWindow {
  id: string
  days: CampaignWeekday[]
  start: string // HH:mm
  end: string   // HH:mm; menor que start = vira a noite
}

export interface CampaignDraft {
  // ...information, benefits, rules, scope
  redemption: {
    categoryIds: string[]
    productIds: string[]
    windows: CampaignRedemptionWindow[]
  }
}

// data/campaignRedemption.ts
export function newCampaignRedemption(): CampaignDraft['redemption']
export function isCampaignRedemption(value: unknown): value is CampaignDraft['redemption']
export function validateCampaignRedemption(value: CampaignDraft['redemption']): CampaignRedemptionErrors
export function isOvernightWindow(window: Pick<CampaignRedemptionWindow, 'start' | 'end'>): boolean
export function formatRedemptionWindow(window: Pick<CampaignRedemptionWindow, 'days' | 'start' | 'end'>): string
export function formatRedemptionTargets(categoryNames: string[], productNames: string[]): string
```

---

## 3. Integração com a API Backend

- `PUT /api/v1/campaigns/{id}/redemption-targets`
  - Corpo: `{ "targets": [{ "targetType": "Category", "categoryId": "…", "productId": null, "productCode": null }, { "targetType": "Product", "categoryId": null, "productId": "…", "productCode": null }] }`
- `PUT /api/v1/campaigns/{id}/redemption-windows`
  - Corpo: `{ "windows": [{ "daysOfWeek": ["Saturday", "Sunday"], "start": "08:00", "end": "12:00" }] }`
- `GET /api/v1/campaigns/{id}`: `redemptionTargets[]` (`id`, `targetType`, `categoryId`, `productId`, `productCode`) e `redemptionWindows[]` (`daysOfWeek`, `start`, `end`).
- Retornos:
  - 200: campanha com as listas gravadas.
  - 400 `VALIDATION_ERROR` / 422 (`CAMPAIGN_REDEMPTION_TARGET_DUPLICATED`, catalogo, fora de rascunho): mensagem da API pela `problemMessage`, como as outras secoes.
  - 500: mensagem generica de gravacao ja existente.
- MSW: as duas rotas guardam as listas na campanha criada e o `GET` as devolve.

---

## 4. Checklist de Implementação

- [x] 1. Tipos (`CampaignWeekday`, `CampaignRedemptionWindow`, `draft.redemption`) e `data/campaignRedemption.ts` (padrao, guarda, validacao, textos)
- [x] 2. Rascunho: padrao, leitura do `localStorage` e `validateCampaignDraft` com a etapa 5
- [x] 3. `CampaignRedemptionForm` (alvos, janelas, aviso da noite) e CSS
- [x] 4. Assistente: etapa 5 nova, revisao na 6, stepper, resumo, Voltar/Continuar
- [x] 5. Etapa 3: textos de ganhar vs usar
- [x] 6. `saveCampaignDraft` com os dois PUTs; `campaignToDraft` relendo; MSW
- [x] 7. Revisao e detalhe com "Onde usar" e "Quando usar"
- [x] 8. Testes e `npm run verify`
- [x] 9. Docs: `PROJECT_STATE.md` e doc da etapa

---

## 5. Casos de Teste Essenciais

- [x] Etapa 5 vazia avanca para a revisao, que mostra "Mesmos produtos da concessao" e "Qualquer dia e horario".
- [x] Janela sabado e domingo 08:00–12:00 aparece como "Sabado e domingo, 08:00–12:00".
- [x] Janela sexta 22:00–01:59 mostra o aviso da meia-noite, avanca e aparece como "Sexta, 22:00–01:59 (vira a noite)".
- [x] Janela sem dia ou com hora vazia nao avanca e foca o campo.
- [x] Limite de 14 janelas.
- [x] Gravar o rascunho na API envia `PUT /redemption-targets` e `PUT /redemption-windows` com os corpos acima (e listas vazias quando nada foi preenchido).
- [x] Reabrir rascunho da API preenche categorias, produtos e janelas.
- [x] Detalhe de um Guid mostra "Onde usar" com o nome da categoria e "Quando usar" com a janela.
- [x] Etapa 3 mostra "Condicoes para ganhar o voucher" e "Valor da compra para usar o voucher".
- [x] Rascunho local antigo sem `redemption` abre com as listas vazias.

---

## 6. Resultado

- `npm run verify`: 45 arquivos, 437 testes, verde. `npm run build` verde (aviso de chunk acima de 500 kB, o de sempre).
- Testes novos: `campaignRedemption.test.ts` (dias, janela noturna, validacao, padrao, rascunho antigo), `CampaignRedemptionForm.test.tsx` (textos, aviso da noite, limite de 14), `campaigns.test.ts` (corpos dos PUT, gravacao com listas vazias, releitura, detalhe com nome do catalogo) e o bloco "Uso do voucher (US-034)" em `CreateCampaignPage.test.tsx` (etapa vazia, foco no dia, janela noturna na revisao, Editar). Os testes antigos so ganharam o passo da etapa nova ate a revisao e os PUT novos na edicao.
- O teste do detalhe achou um caso real: campanha sem `networkId` nao buscava os nomes; corrigido.
- Sem conferencia visual no navegador nesta sessao.

Arquivos:

- Criados: `src/data/campaignRedemption.ts` e `.test.ts`, `src/components/campaigns/create/CampaignRedemptionForm.tsx`, `.css` e `.test.tsx`, `docs/CAMPAIGN_REDEMPTION.md`, esta spec.
- Modificados: `types/campaign.ts`, `data/campaignDraft.ts`, `schemas/campaignSchema.ts`, `pages/CreateCampaignPage.tsx`, `CampaignRulesForm.tsx`, `CampaignReview.tsx`, `data/campaignReview.ts`, `data/campaignDetails.ts`, `services/campaigns.ts`, `mocks/handlers/campaigns.ts`, os testes correspondentes, `agents.md` e `docs/PROJECT_STATE.md`.

Commit sugerido (nao feito, a pedido): `feat(campaigns): adiciona a etapa de uso do voucher no assistente (#59)`
