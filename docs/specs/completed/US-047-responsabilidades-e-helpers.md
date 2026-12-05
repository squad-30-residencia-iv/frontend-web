# US-047 — Responsabilidades e helpers (F-17/F-18)

## Escopo aprovado
Separar o serviço de campanhas em módulos por responsabilidade com fachada compatível. Separar composição e lógica do assistente, concentrando seu estado de formulário em reducer tipado. Extrair os painéis do detalhe e a lógica de aplicações. Preservar CSS, imports públicos, contratos HTTP, erros e regras. A ilustração já foi extraída na US-044.

Unificar isRecord, validação de Guid, interpretação de ProblemDetails e download/escape CSV. Preservar os formatos públicos: relatório sem BOM até o download, auditoria com BOM no conteúdo; aspas obrigatórias da auditoria e condicionais dos relatórios. Neutralizar fórmulas também após espaços/controles. Não adicionar dependências nem alterar backend.

## Aceite
- [x] Módulos menores com responsabilidades claras e compatibilidade dos imports.
- [x] Estado do wizard tipado, sem alterar navegação ou validação.
- [x] Helpers compartilhados com testes de segurança e regressão de exportação.
- [x] Verify e build aprovados, docs atualizadas; sem commit/push.

## Validação final

- npm run verify aprovado: TypeScript e 535 testes em 58 arquivos.
- npm run build aprovado; avisos existentes de anotação PURE do Zod, sem erro.
- git diff --check aprovado.
- Primeira execução detectou diferença no MIME do CSV; restaurado text/csv;charset=utf-8, com testes de BOM único e liberação de recursos. Nova suíte completa aprovada.
- Sem alteração no backend, dependências ou CSS. Sem commit/push.

## Arquivos e redução de tamanho

Serviço de campanhas: fachada compatível e sete módulos em services/campaigns. Criação: página de 288 linhas, hooks useCampaignWizard/useWizardState/useEditableCampaign. Detalhe: página de 169 linhas e CampaignDetailsPanels. Aplicações: página de 196 linhas e useApplications. Helpers em lib/guards e lib/csv, Guid reutilizado e ProblemDetails unificado. Imports dos serviços, mocks, rascunho e exportações atualizados. Novos testes de CSV, guard, ProblemDetails e reducer. Documentação FRONTEND_MODULES.md, PROJECT_STATE.md e agents.md atualizada.

Os testes existentes de páginas e serviços foram preservados. A lógica não desapareceu: foi extraída dos arquivos de composição para os respectivos módulos e hooks.
