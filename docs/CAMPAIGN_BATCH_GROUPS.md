# Lote por grupos cadastrados

O wizard escolhe grupos da rede cadastrados pelo administrador, agrega a seleção e apresenta os grupos escolhidos. Não há importação CSV/CPF no formulário da campanha; esse fluxo foi substituído e sua spec arquivada.

Com sessão/rede, preview calcula clientes únicos e o salvamento grava PUT customer-groups na campanha. A API é a referência dos vínculos/contagens persistidas. Seleção em memória não é salva no rascunho local: o feedback avisa para selecionar novamente ao reabrir esse rascunho. Ao editar campanha da API, vínculos podem ser carregados.

A revisão avisa que os vouchers do lote são emitidos pelo backend no início da vigência. O portal não realiza essa emissão. Veja [serviço de grupos](../src/services/customerGroups.ts), [wizard](../src/components/campaigns/create/useCampaignWizard.ts), [integração](CAMPAIGN_API_INTEGRATION.md) e [specs](specs/README.md).
