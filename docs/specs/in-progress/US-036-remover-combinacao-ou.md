# Especificacao Tecnica: US-036 - Remover combinacao OU no assistente

> Status: In Progress
> Historia de Usuario Relacionada: cancelamento da GH-078 / US-035. A API so avalia condicoes em E; o radio Basta uma nao e persistido.
> Responsavel: Danilo Araujo
> Data: 2026-11-30

---

## 1. Contexto & Regras de Negocio

A etapa Regras oferece Exigir todas / Basta uma (`conditionMatch` e `restrictionMatch`). A API so persiste E. Manter o radio e o campo no rascunho nao faz sentido.

**O que a tela faz**

- Tira os radios **Exigir todas** / **Basta uma** de condicoes e de restricoes.
- Tira `conditionMatch` e `restrictionMatch` do `CampaignDraft`.
- Entre dois ou mais cards, o conector permanece **E** (o motor e cumulativo).
- Grupo vazio continua com o texto "Nenhuma condicao/restricao cadastrada neste grupo."
- Revisao lista as regras unidas por " E "; some o rotulo "Pelo menos uma — OU".
- `campaignPersistBlocker` deixa de tratar combinacao `any` (nao ha mais o valor). Os outros bloqueios ficam.

Rascunho antigo no `localStorage` com `any` continua carregando: a validacao ignora esses campos extras; o proximo save local ja sai sem eles.

**Fora:** contrato da API, motor, publico restrito.

---

## 2. Contratos de Dados

```typescript
rules: {
  audience: 'all' | ''
  conditions: CampaignCondition[]
  restrictions: CampaignRestriction[]
}
```

`isCampaignRules` nao exige `conditionMatch` / `restrictionMatch`.

---

## 3. Integracao com a API Backend

Sem mudanca. `PUT /conditions` segue so com a lista (todas cumulativas).

---

## 4. Checklist de Implementacao

- [x] 1. Spec; apagar GH-078 e US-035
- [x] 2. Tipos, `newCampaignRules`, `isCampaignRules`
- [x] 3. `CampaignRulesForm` sem radios; conector E
- [x] 4. Revisao e `campaignPersistBlocker`
- [x] 5. Testes e `npm run verify`

---

## 5. Casos de Teste Essenciais

- [x] Nao ha radio Basta uma / Exigir todas
- [x] Duas restricoes mostram conector E
- [x] Voltar e avancar preserva as colecoes, sem combinacao OU
- [x] Bloqueio de beneficio extra permanece; nao ha bloqueio "valem juntas"
