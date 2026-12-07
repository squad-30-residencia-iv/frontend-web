# Guia de agentes — frontend-web

Fonte única de instruções do repositório. Adaptadores dos editores apenas apontam para este arquivo.

## Fluxo
- Leia docs/PROJECT_STATE.md e docs/README.md antes de alterar arquivos; consulte a spec e os contratos relevantes.
- SDD: registre o escopo solicitado em docs/specs/in-progress antes de implementar; preserve requisitos e decisões confirmados pelo usuário.
- Use o índice docs/specs/README.md para IDs canônicos. Não reutilize número reservado; nomes históricos foram preservados.
- Ao concluir, execute npm run verify e npm run build. Atualize documentação quando comportamento, arquitetura ou pendências mudarem; não acrescente diário ou edições cosméticas ao PROJECT_STATE.
- Mova a spec concluída para completed; versões substituídas vão para archive com motivo. Não declare pendência concluída sem evidência.
- Informe alterações, validações, limitações e sugestão de commit/PR. Não faça commit/push sem solicitação.

## Arquitetura e contratos
- React/TypeScript estrito, Tailwind v4, HeroUI, React Router. Sem any, endpoints fictícios ou backend alterado fora do escopo autorizado.
- Telas em src/pages; componentes exclusivos em src/components/<funcionalidade>. Shared somente com reutilização real; não duplicar componentes.
- API usa services/api.ts (cookie `vc_session`, `withCredentials`, CSRF `X-Requested-With`; sem JWT no `localStorage`). Campanhas mantêm fachada services/campaigns.ts e módulos internos por responsabilidade.
- Reutilize lib/guards, lib/csv, services/campaignId e services/problemDetails. Não duplicar guard, Guid, CSV ou parsing de erros.
- Use os schemas/DTOs atuais; recuse status desconhecido. Não descartar silenciosamente dados que o backend não suporta: preserve rascunho e explique bloqueios.
- Leia backend-api somente quando necessário para confirmar contrato, sem modificá-lo ou executar migrações sem autorização.
- Nunca versionar .env, credenciais ou segredos reais. Mocks ficam em desenvolvimento/testes.

## Interface e segurança
- Telas internas usam PortalLayout com activeSection; PageHeader nas páginas internas, HomeGreeting na Home.
- Rotas vivem em navigation/routes.tsx. Use navigate/replaceRoute e readNavigationState; preserve modificadores de links e estado do Router.
- Guards negam por padrão; papéis de ações são explícitos e podem ser null. Identidade vem da sessão, sem gestor demonstrativo como fallback.
- Login: JSON `{ expiresIn, message, profile }` sem `token`. Storage só perfil e instante de expiração. Sair chama `POST /api/v1/auth/logout`.
- Ocultar ação não substitui validação do servidor. Preserve confirmação, loading, prevenção de duplicidade e feedback.
- Efeitos devem ter dependências estáveis/completas e descartar respostas após desmontar. Não suprimir lint de hooks para contornar loops.
- Preservar acessibilidade, responsividade e estados loading, sucesso, vazio e erro recuperável. Documentar quando revisão visual não puder ocorrer.

## Estilos
- CSS semântico em kebab-case junto ao componente/página, importado por ele; prefixo do domínio. Evitar inline e valores arbitrários repetidos.
- Tema e tokens globais em src/styles.css/@theme. Usar tokens de marca e HeroUI; não criar tailwind.config.ts nem redeclarar --color-surface/muted/success/warning da biblioteca.
- Estilos compartilhados não dependem de seletores de página. Manter estados de interação e media queries no CSS adjacente.

## Validação e documentação
- npm run verify = tipos, ESLint sem avisos, testes MSW/Vitest; o CI também roda `check:prod-bundle` depois do build (MSW fora do `dist`).
- Testes devem validar comportamento, limites e falhas; usar relógio determinístico quando houver datas.
- npm run docs:generate atualiza índices; npm run docs:check confere links de entrada, IDs e estado curto. Esses comandos não exigem edição cosmética de memória.
- Instalação dos hooks é explícita: npm run hooks:install. Verify falho bloqueia push; PROJECT_STATE sem mudança apenas avisa. Não sugerir no-verify como solução.
- Detalhes técnicos e guias vigentes estão em docs/README.md; histórico não substitui contratos nem estado atual.
