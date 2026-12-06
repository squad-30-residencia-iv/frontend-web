# Ciclo de campanhas

O papel é obtido da sessão: analista vira analyst, gestor vira manager; administrador/papel desconhecido não recebe permissões de campanha. Não existe currentUser padrão nem inferência pelo cargo visual.

| Ação | Origem | Papel |
| --- | --- | --- |
| Submeter | Rascunho | Analista |
| Aprovar/reprovar | Pendente | Gestor |
| Pausar | Ativa | Analista ou gestor |
| Encerrar | Ativa ou pausada | Analista ou gestor |

Campanhas reais usam os POSTs de decisão e o status devolvido pela API, inclusive Agendada. O mock local conserva política e feedback para testes. Todas as ações pedem confirmação; requisição pendente impede duplicidade, falha preserva status/dados. Motivo de reprovação segue o contrato, sem obrigatoriedade nova na UI. Não há reativação.

Edição somente em rascunho; fora dele, Duplicar cria outro rascunho. Veja [integração](CAMPAIGN_API_INTEGRATION.md), [política](../src/data/campaignWorkflow.ts), [diálogo](../src/components/campaigns/CampaignActionDialog.tsx) e [testes](../src/pages/CampaignWorkflow.test.tsx).
