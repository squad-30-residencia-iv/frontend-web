# US-053 — Cabeçalhos de segurança na Vercel (F-05)

## Escopo autorizado
Vercel confirmada pela usuária. Configurar CSP e cabeçalhos no host, sem backend, alteração da autenticação ou publicação automática.

## Requisitos
- Configuração programática da Vercel com origem HTTPS explícita obtida de VITE_API_BASE_URL; recusar configuração insegura em deploy.
- Scripts somente da própria origem, sem eval/inline; estilos inline permitidos por compatibilidade com HeroUI/React Aria.
- Bloquear frames/objetos, restringir conexões, fontes, base e formulários. Imagens locais, dados/blob e origens HTTPS explicitamente autorizadas.
- Nosniff, política de referência, permissões e proteção contra iframe; HSTS somente na hospedagem HTTPS.
- Preservar arquivos estáticos e acesso direto às rotas SPA. Não aplicar a CSP de produção ao servidor Vite/MSW de desenvolvimento.
- Testar políticas, validação de origens e configuração SPA; executar verify/build e conferir docs.

## Limites
A verificação dos cabeçalhos entregues e das interações em navegador no Preview depende de deploy posterior. JWT permanece no armazenamento atual (F-01); logout remoto continua dependendo do backend (F-14).

## Resultado da implementação
- Configuração programática vercel.mjs, helper de política e treze testes novos; sem novas dependências.
- Origens de API/imagens validadas; CSP e cinco cabeçalhos auxiliares aplicados a todas as rotas; fallback SPA configurado.
- npm run verify aprovado: tipos, lint e 563 testes em 60 arquivos. O primeiro lint apontou formatação no teste novo, corrigida antes da execução aprovada.
- npm run build aprovado; somente avisos já existentes de anotação PURE do Zod.
- Guia VERCEL_SECURITY, variáveis públicas de exemplo, README e PROJECT_STATE atualizados.
- Conferência do CDN/navegador no Preview permanece pendente, com passos no guia. Não houve publicação, commit, push ou modificação de backend/.env.
