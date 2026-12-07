# US-049 — Estilos e tokens (F-23)

## Escopo
Seguir o padrão vigente: classes CSS semânticas e estilos junto aos componentes. Extrair classes arbitrárias do LoginPage, Brand e ilustração para CSS adjacente; registrar cores próprias do login no tema e reutilizar a marca do portal. Preservar desenho SVG, campos, lógica, proporções, breakpoint e responsividade; corrigir o texto explicativo que pode cair a 8px para unidade rem legível e escalável.

Remover inline em ProtectedRoute e ApplicationsPage, preservando cores semânticas. Não reescrever todo o CSS do portal nem alterar backend, autenticação, papéis, rotas ou dependências. F-26/F-27 ficam no próximo bloco.

## Aceite
- [x] Login e componentes com CSS semântico adjacente e cores via tokens.
- [x] Sem inline nos pontos do relatório; tipografia auxiliar legível.
- [x] Mesmos estados, controles e comportamento responsivo; validação visual quando disponível.
- [x] Verify/build aprovados, documentação atualizada; sem commit/push.

## Validação final

- npm run verify aprovado: TypeScript, lint sem avisos e 535 testes em 58 arquivos.
- npm run build aprovado; avisos existentes de anotação PURE do Zod.
- Tokens e classes conferidos no CSS de produção; git diff --check aprovado.
- Conferência visual desktop/mobile não realizada: o host do navegador estava indisponível. Não se declara equivalência visual testada nem conformidade WCAG com base no JSDOM.
- Servidor temporário de conferência encerrado. Sem commit/push.

## Arquivos e decisões

LoginPage.tsx/CSS, Brand.tsx/CSS, CampaignIllustration.tsx/CSS e styles.css: classes semânticas, tema próprio do login e marca compartilhada. ProtectedRoute.tsx/CSS e ApplicationsPage.tsx/CSS: inline substituído por classes. LOGIN_SESSION.md e PROJECT_STATE.md atualizados. Sem mudanças no backend ou dependências.

Mantidos divisão 49,4/50,6, breakpoint 48rem, SVG, controles e lógica. Texto auxiliar em 0,875rem; assinatura da marca com mínimo 0,75rem; quebra de palavras para ampliação. Não foram adicionados testes que apenas verificam nomes de classes: a suíte existente cobre o comportamento, e o build cobre a compilação do CSS. A revisão visual continua indicada no PR.
