# Login e identidade da sessão

F-13, F-15 e F-20 — US-045.

`navigation/safeRedirect.ts` valida o parâmetro `from` tanto no AuthContext quanto na LoginPage. Aceita caminhos internos, preservando query e hash. Destinos externos, barras invertidas, controles, caminhos malformados e retorno ao próprio login usam `/home`. O destino é capturado antes da autenticação assíncrona, evitando a perda do retorno após o login.

A identidade vem exclusivamente da sessão. Sem usuário, a Home mostra “Olá!” e a sidebar “Sessão não identificada / Sem perfil”. Não existe perfil demonstrativo de gestor como fallback. O papel nas ações e nos detalhes de campanha é obrigatório e pode ser null, que não concede ações.

Os campos do login recebem strings do HeroUI. Refs dos inputs nativos direcionam o foco ao primeiro campo inválido; não há busca global por seletores. Mantidos validação, tratamento de erros e bloqueio durante envio.

Nenhuma mudança no backend, contrato HTTP, expiração do JWT ou logout remoto faz parte deste bloco. A autorização final continua sendo responsabilidade da API.

## Estilos — F-23 / US-049

LoginPage, Brand e CampaignIllustration usam classes semânticas e CSS adjacente. As superfícies próprias do login ficam nos tokens `--color-login-*` do tema; ícone e destaque usam `--color-brand`, compartilhado com o portal. O SVG extraído na US-044 foi preservado.

Mantidos o breakpoint de 48rem, a divisão desktop 49,4%/50,6%, o formulário e a ilustração oculta em telas menores. O texto auxiliar passa a 0,875rem (14px com raiz de 16px) e a assinatura da marca tem mínimo de 0,75rem. Títulos admitem quebra de palavras ao ampliar texto. Aplicações e a mensagem de acesso negado também usam classes no lugar de inline.

Os testes validam o comportamento; o build valida a compilação dos estilos. Tokens e classes foram conferidos no CSS de produção. A inspeção visual desktop/mobile não foi realizada: o host de navegador retornou indisponibilidade. Isso não constitui comprovação visual de responsividade ou conformidade WCAG.

## Expiração reativa — F-12 / US-052

AuthProvider agenda a expiração pelo exp do JWT, limpa a sessão e retorna ao login com caminho interno seguro (query/hash preservados). O temporizador é limitado ao máximo do navegador e reprogramado para tokens longos. Foco e retorno à aba revalidam a sessão após suspensão; eventos de storage sincronizam a sessão entre abas. Timers e listeners são removidos ao desmontar ou trocar usuário. O interceptor 401 reutiliza a mesma invalidação. Não há refresh nem revogação remota; a API continua responsável pela autorização.
