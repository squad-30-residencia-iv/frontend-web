# Especificacao Tecnica: US-040 - Período real e indicadores sem variação fictícia na listagem

> Status: Completed
> Historia de Usuario Relacionada: frontend-web#61 (Higiene mínima do assistente), item F-16 da auditoria
> Responsavel: Gabriel Torres
> Data: 2026-11-30

---

## 1. Contexto & Regras de Negocio

Fatia 4 da fila da auditoria alinhada em 2026-11-30. O handoff põe o F-16 entre os dois itens da fatia 4 que valem um commit curto.

- **Período:** o filtro "Últimos 30 dias" e "Últimos 90 dias" da listagem de campanhas usava datas fixas de 2024 (`2024-11-01`, `2024-09-02`, `2024-11-30`). Com campanhas reais de 2026, o filtro não mostrava nada. Passa a usar a data de hoje, no fuso do navegador: a campanha entra quando a vigência cruza os últimos N dias, contando hoje (de hoje − (N − 1) até hoje, inclusive).
- **Aviso do período:** "Período de vigência com referência em 30/11/2024 (dados demonstrativos)" vira "Vigência entre DD/MM/AAAA e hoje.", com a data de início do período.
- **Indicadores:** os quatro cards (ativas, agendadas, pausadas, encerradas) mostravam variações fixas (`+4.8%`, `+1.2%`, `-2.4%`, `+12.5%`) que nenhuma fonte calcula. Saem; o card mostra só a contagem real da lista.

Estados de tela: sem mudança (carregando, erro, vazio e lista seguem iguais).

---

## 2. Contratos de Dados (Interfaces TypeScript / Schemas)

Sem contrato novo. `Campaign.start` e `Campaign.end` continuam `AAAA-MM-DD`.

---

## 3. Integração com a API Backend

Sem mudança: o filtro continua no navegador, sobre a lista de `GET /api/v1/campaigns?networkId=`.

---

## 4. Checklist de Implementação

- [x] 1. Período calculado a partir de hoje e aviso com a data de início
- [x] 2. Cards sem a variação fictícia (e o CSS que só servia a ela)
- [x] 3. Testes com a data fixada (`vi.setSystemTime`)
- [x] 4. `npm run verify`

---

## 5. Casos de Teste Essenciais

- [x] Com hoje em 30/11/2024, "Últimos 30 dias" mantém o resultado de antes e o aviso mostra "Vigência entre 01/11/2024 e hoje."
- [x] Com hoje em 30/11/2026, campanhas de 2024 não entram nos últimos 30 dias.
- [x] Os cards não mostram percentual de variação.

Testes em `pages/CampaignManagementPage.test.tsx`, com a data fixada por `vi.setSystemTime` (só o `Date` é falso, para o `userEvent` seguir funcionando). O caso com hoje em 30/11/2026 usa "Últimos 90 dias".

**Validação (2026-11-30):** `npm run verify` verde.
