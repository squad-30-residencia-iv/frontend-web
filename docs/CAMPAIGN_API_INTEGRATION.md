# Integração de campanhas

O frontend usa services/api.ts para token/erros e a fachada services/campaigns.ts. Os módulos de [campanhas](../src/services/campaigns/api.ts) concentram leitura, gravação, decisões e duplicação. O [inventário gerado](CODE_MAP.md) lista chamadas; parâmetros, validação e DTOs estão nos serviços/schemas.

- Listagem e Home usam networkId da sessão; detalhes/edição usam Guid validado.
- Rascunho salva POST/PUT e configura itens, quantidades, público, validade, condições, restrições, escopo/canais, alvos/janelas de resgate e grupos do lote. O id salvo permite completar uma gravação interrompida.
- Analista submete; gestor aprova/reprova; ambos pausam ativa ou encerram ativa/pausada. Status vem do servidor. Ver [workflow](CAMPAIGN_WORKFLOW.md).
- Fora de rascunho a configuração fica congelada. Duplicação abre a cópia em rascunho; alterações que a tela não representa exibem avisos explícitos.
- Lote com grupos usa preview e grava customer-groups; emissão pertence ao backend, não ao portal.
- Teto percentual monetário, benefícios extras e múltiplas restrições sem suporte são bloqueados antes de enviar; não descartar dados para adaptar um DTO. Fonte: [persistRules](../src/services/campaigns/persistRules.ts).
- Vouchers, histórico, Relatórios e Auditoria já consultam seus serviços API com rede; não permanecem somente locais. Testes isolados usam MSW/repositório conforme o loader.

Backend não foi alterado nesta revisão documental. Consulte [módulos](FRONTEND_MODULES.md), [specs](specs/README.md), serviços e schemas para o contrato efetivo; registros históricos descrevem etapas anteriores da integração.
