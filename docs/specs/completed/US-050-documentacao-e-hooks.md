# US-050 — Documentação e hooks (F-26/F-27)

## Escopo
Enxugar PROJECT_STATE para o estado vigente (até 60 linhas), preservar o texto anterior em arquivo histórico marcado e criar índice de documentação/specs. Distinguir specs obsoletas, pendências reais e concluídas; atribuir identificadores com sufixos aos IDs repetidos, preservando nomes de arquivos históricos para não romper referências antigas.

Manter agents.md como fonte única de instruções (nome existente, sem renomeação apenas de caixa no Windows); adaptadores de editores e prompts apontam para ela. Corrigir referências locais inexistentes e documentar instalação/execução do frontend sem credenciais reais.

Remover prepare que altera Git implicitamente; fornecer instalação explícita de hooks. Pre-push mantém verify obrigatório; ausência de PROJECT_STATE ou referência de comparação vira aviso, sem recomendar no-verify. Testar falha técnica, aviso documental, comparação indisponível e instalação explícita sem alterar a configuração Git real.

Não alterar backend, telas, autenticação ou dependências funcionais. Não transformar pendências históricas em concluídas sem evidência.

## Aceite
- [x] Estado vigente curto, histórico preservado e índice de specs com IDs únicos.
- [x] Uma fonte de instruções e referências documentais atualizadas.
- [x] Hooks instalados só explicitamente; verify bloqueia falhas e memória apenas avisa.
- [x] Testes, verify/build e checagem de documentação aprovados; sem commit/push.

## Resultado final

- npm run verify aprovado: tipos, lint e 545 testes em 59 arquivos (9 casos do hook/instalador e 1 guard de login acrescentados).
- npm run build aprovado; avisos existentes de anotação PURE do Zod.
- npm run docs:generate e docs:check aprovados: IDs únicos, índices atuais, links de entrada e PROJECT_STATE com 35 linhas.
- Sintaxe Bash conferida com Git Bash -n. Instalador testado com funções simuladas: nenhum git config real, commit ou push executado.

## Decisões e arquivos

Mantido agents.md como fonte única no nome existente; adaptadores, prompts e README simplificados. Snapshot integral de PROJECT_STATE em docs/archive, estado vigente curto, guias de Home, campanhas, lote, Auditoria, Vouchers e Aplicações alinhados ao código. Specs antigas de login, Home, Relatórios e lote CSV arquivadas. Specs de nome na sessão, produto por código e máscaras de CPF reconciliadas com código/testes e concluídas; sem declarar entrega nova de backend.

IDs históricos repetidos receberam sufixos nos títulos e no índice gerado; nomes dos arquivos concluídos foram preservados para compatibilidade. docs/README e docs/specs/README orientam fontes vigentes; CODE_MAP deriva rotas e expressões HTTP do AST e não substitui schemas/DTOs. docs:check é comando de manutenção, não uma exigência de editar memória a cada push.

prepare removido, hooks:install explícito com guarda do clone e permissão executável. Wrapper Bash delega ao runner Node: verify continua obrigatório; comparação documental ausente/falha apenas avisa, inclusive sem origin/main/ancestral. Não sugere no-verify. Scripts mjs também passam pelo lint. Testes simulam falha técnica, indisponibilidade, aviso/ausência de aviso e instalação no clone correto/incorreto.

Pendências reais preservadas: N+1 inicial depende do backend, revisão visual US-049 e conferência manual de cadastros, limitações de DTO, ESLint 9/ws de desenvolvimento e CSS sem uso. Nenhuma tela, contrato HTTP ou backend alterado.
