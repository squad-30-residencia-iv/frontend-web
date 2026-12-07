# Responsabilidades e helpers — US-047 (F-17/F-18)

## Campanhas

`src/services/campaigns.ts` permanece como fachada pública compatível. Os consumidores continuam importando esse caminho; detalhes internos ficam em `services/campaigns/`:

| Módulo | Responsabilidade |
| --- | --- |
| model | Tipos básicos, status conhecidos e leitura da listagem |
| detailParser | Leitura e tipos do detalhe retornado pela API |
| listPresentation | Conversão para listagem e Home |
| detailPresentation | Seções, validade e apresentação do detalhe |
| toDraft | Conversão do detalhe para o assistente, incluindo avisos |
| persistRules | Bloqueios, avisos e corpos tipados da gravação |
| api | Consultas, salvamento, decisões e duplicação HTTP |

A extração preserva os corpos das funções e os contratos. Os tipos públicos usam reexports explícitos; helpers internos não são adicionados à fachada.

## Páginas e hooks

- `CreateCampaignPage` compõe os formulários, resumo, cabeçalho e modais. `useCampaignWizard` coordena validação, navegação e persistência; `useWizardState` concentra rascunho, etapa, erros e etapas visitadas em reducer tipado, preservando updates funcionais. `useEditableCampaign` controla carregamento, cancelamento lógico, falhas e nova tentativa ao editar. A memoização da US-046 foi preservada.
- `CampaignDetailsPage` coordena carregamento e ações. Os painéis de apresentação estão em `components/campaigns/details/CampaignDetailsPanels.tsx`, usando o CSS original da página.
- `ApplicationsPage` compõe a tela; `components/satellite/useApplications.ts` coordena consultas, estados, ações e modais.
- A ilustração do login já é SVG estático desde a US-044.

## Helpers compartilhados

- `lib/guards.ts`: único isRecord em produção e mocks, preservando a semântica anterior (objetos não nulos, inclusive arrays; cada parser continua validando os campos).
- `services/campaignId.ts`: único regex de Guid, usado também no id salvo do rascunho. Continua leve para as rotas.
- `services/problemDetails.ts`: única leitura de mensagens; prioridade detail, message e errors, com fallback para valores inválidos. Mantidas as classes específicas de erro do login e os códigos de produtos.
- `lib/csv.ts`: escape, serialização e download. Neutraliza fórmulas após espaços e controles, escapa aspas, usa separador ponto e vírgula e CRLF. Auditoria mantém células sempre entre aspas e BOM no conteúdo; Relatórios mantém aspas condicionais e adiciona BOM no download. O downloader evita BOM duplicado e libera URL/elemento mesmo se houver falha no clique.

Sem alteração no backend, dependências, regras de permissões, DTOs, endpoints ou estilos. As suítes existentes exercitam os imports públicos, fluxos do wizard, detalhes, aplicações e exportações; os testes novos cobrem helpers e preservação de updates do reducer.
