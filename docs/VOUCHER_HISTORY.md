# Histórico do voucher

A rota protegida `/vouchers/:voucherId/historico` abre pela Consulta e mantém Vouchers ativo. A sessão autenticada consulta `GET /api/v1/vouchers/{id}` pelo serviço compartilhado; testes isolados usam o loader local. Não há um placeholder pendente de implementação.

PageHeader, resumo e linha do tempo apresentam os dados disponíveis do voucher e suas movimentações. Não completar lacunas da API com eventos fictícios. Carregamento, erro recuperável, registro não encontrado e sucesso são tratados. Voltar e breadcrumb retornam à Consulta.

Fontes: [página](../src/pages/VoucherHistoryPage.tsx), [serviço](../src/services/vouchers.ts), [Consulta](VOUCHER_LOOKUP.md) e [specs](specs/README.md). A spec histórica de UI foi complementada pela integração das telas de acompanhamento.
