# Consulta de Vouchers

`/vouchers` usa PortalLayout com Vouchers ativo e PageHeader. Na sessão com rede, `services/vouchers.ts` consulta `GET /api/v1/vouchers?networkId=`. Sem rede autenticada, mostra estado explícito; o repositório local é usado em testes isolados, sem mascarar falhas da API.

Cards resumem a fonte carregada. Busca por código/cliente e filtros de campanha, status e período são aplicados localmente; limpar restaura a primeira página. A identificação do cliente permanece mascarada. Tabela com rolagem horizontal e paginação mantém estados de carregamento, sucesso, vazio e erro com nova tentativa.

O menu Ver histórico abre `/vouchers/:voucherId/historico`, uma tela implementada, sem placeholder. A consulta não realiza emissão nem resgate operacional de vouchers.

Fontes: [página](../src/pages/VoucherLookupPage.tsx), [serviço](../src/services/vouchers.ts), [histórico](VOUCHER_HISTORY.md), [rotas](ROUTING.md) e [specs](specs/README.md). Valores e datas das primeiras specs eram demonstrativos.
