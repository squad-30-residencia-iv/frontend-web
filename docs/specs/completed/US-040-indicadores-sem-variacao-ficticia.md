# Especificacao Tecnica: US-040 - Indicadores da listagem sem variação fictícia

> Status: Completed
> Historia de Usuario Relacionada: frontend-web#61 (Higiene mínima do assistente), item F-16 da auditoria
> Responsavel: Gabriel Torres
> Data: 2026-11-30

---

## 1. Contexto & Regras de Negocio

Fatia 4 da fila da auditoria alinhada em 2026-11-30. O F-16 tem duas partes: o período de 2024 no filtro da listagem e os percentuais fictícios nos cards.

- **Período:** segue a regra do PR #68 (filtros da Home e de campanhas, US-033, issue #58). Na sessão real, o filtro de período fica oculto, porque o `GET /api/v1/campaigns` não tem parâmetro de período. A referência fixa em 30/11/2024 só aparece com os dados de demonstração injetados por propriedade. Esta spec não mexe no filtro, para não contradizer nem conflitar com o #68.
- **Indicadores:** os quatro cards (ativas, agendadas, pausadas, encerradas) mostravam variações fixas (`+4.8%`, `+1.2%`, `-2.4%`, `+12.5%`) que nenhuma fonte calcula. Elas saem; o card mostra só a contagem real da lista.
- As regras de CSS `.campaign-change` ficam sem uso. Removê-las cairia nos mesmos trechos do CSS que o #68 altera, e por isso a limpeza fica para depois dele.

Estados de tela: sem mudança.

---

## 2. Contratos de Dados (Interfaces TypeScript / Schemas)

Sem contrato novo. Os itens de `metrics` perdem o campo `change`.

---

## 3. Integração com a API Backend

Sem mudança.

---

## 4. Checklist de Implementação

- [x] 1. Cards sem a variação fictícia
- [x] 2. Filtro de período intocado (regra do #68)
- [x] 3. Teste dos cards em arquivo próprio, sem cruzar com os testes que o #68 altera
- [x] 4. `npm run verify`

---

## 5. Casos de Teste Essenciais

- [x] Os cards não mostram percentual e mostram a contagem real de cada status.

Teste em `pages/CampaignManagementMetrics.test.tsx`.

**Validação (2026-11-30):** `npm run verify` verde. A simulação da mescla com o #68 não acrescenta conflito em código.
