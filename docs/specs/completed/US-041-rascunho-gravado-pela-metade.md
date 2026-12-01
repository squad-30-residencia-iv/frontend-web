# Especificacao Tecnica: US-041 - Mensagem clara quando a gravação do rascunho para no meio

> Status: Completed
> Historia de Usuario Relacionada: item F-07 da auditoria (higiene do assistente; relacionado à frontend-web#61)
> Responsavel: Gabriel Torres
> Data: 2026-11-30

---

## 1. Contexto & Regras de Negocio

Fatia 4 da fila da auditoria alinhada em 2026-11-30. O handoff pede uma mensagem clara, sem criar um endpoint único de gravação.

- O assistente grava o rascunho em vários passos: `POST /api/v1/campaigns` (ou `PUT` dos dados básicos) e depois um `PUT` por parte (alvos, quantidades, grupos, público, validade, restrições, uso do voucher, condições, escopo).
- Se um `PUT` falha no meio, a campanha já existe na API com as partes anteriores, mas a mensagem dizia só "Não foi possível registrar a campanha... tente novamente". Parecia que nada tinha sido gravado, e quem saía da tela deixava um rascunho incompleto na lista sem saber.
- Passa a ser:
  - **Falha depois de a campanha existir** (o `POST` deu certo nesta gravação, ou o rascunho já existia): a mensagem da API vem seguida de "O rascunho já está na lista de campanhas, mas a gravação parou em "{etapa}" e não foi concluída. Seus dados continuam nesta tela: salve de novo para completar."
  - **Falha no `POST` inicial:** a mensagem de hoje, porque nada foi gravado.
- A etapa é a do assistente a que a parte pertence: "Informações", "Alvos e benefícios", "Regras e público", "Onde vale" ou "Uso do voucher".
- Salvar de novo completa: o id do rascunho criado já fica guardado (`writeSavedCampaignId`), então a nova tentativa usa só `PUT` e não cria outra campanha. Isso já era assim e continua.
- Os códigos de produto recusados continuam no `ApiProblemError`, para a tela voltar à etapa 2.

---

## 2. Contratos de Dados (Interfaces TypeScript / Schemas)

```typescript
/** Complemento da mensagem quando a campanha já existe e a gravação parou numa etapa. */
export function partialSaveNote(step: string): string
```

---

## 3. Integração com a API Backend

Sem rota nova; as mesmas chamadas de `saveCampaignDraft`.

---

## 4. Checklist de Implementação

- [x] 1. `saveCampaignDraft` registra a etapa de cada `PUT` e acrescenta o aviso quando a campanha já existe
- [x] 2. `ApiProblemError` preservado (códigos recusados)
- [x] 3. Testes do serviço: falha no meio, nova tentativa sem novo `POST`, falha no `POST` sem o aviso
- [x] 4. `npm run verify`

---

## 5. Casos de Teste Essenciais

- [x] `PUT` de itens falha depois do `POST`: a mensagem traz a da API e o aviso com "Alvos e benefícios"; a nova tentativa grava sem outro `POST`.
- [x] `POST` falha: a mensagem não fala em rascunho gravado.
- [x] `PUT` do escopo recusado num rascunho que já existia: aviso com "Onde vale".

Testes em `services/campaigns.test.ts`. O caso dos itens estende o teste de "cria uma vez e reaproveita o id"; o de quantidades é o mesmo caminho, porque os dois são da etapa "Alvos e benefícios". A tela não mudou: ela já mostra a mensagem do erro em "Não foi possível concluir o salvamento".

**Validação (2026-11-30):** `npm run verify` com 47 arquivos e 448 testes.
