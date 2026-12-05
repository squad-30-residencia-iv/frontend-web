# Login e identidade da sessão

F-13, F-15 e F-20 — US-045.

`navigation/safeRedirect.ts` valida o parâmetro `from` tanto no AuthContext quanto na LoginPage. Aceita caminhos internos, preservando query e hash. Destinos externos, barras invertidas, controles, caminhos malformados e retorno ao próprio login usam `/home`. O destino é capturado antes da autenticação assíncrona, evitando a perda do retorno após o login.

A identidade vem exclusivamente da sessão. Sem usuário, a Home mostra “Olá!” e a sidebar “Sessão não identificada / Sem perfil”. Não existe perfil demonstrativo de gestor como fallback. O papel nas ações e nos detalhes de campanha é obrigatório e pode ser null, que não concede ações.

Os campos do login recebem strings do HeroUI. Refs dos inputs nativos direcionam o foco ao primeiro campo inválido; não há busca global por seletores. Mantidos validação, tratamento de erros e bloqueio durante envio.

Nenhuma mudança no backend, contrato HTTP, expiração do JWT ou logout remoto faz parte deste bloco. A autorização final continua sendo responsabilidade da API.
