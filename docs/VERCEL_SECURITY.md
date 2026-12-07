# Segurança de hospedagem — F-05 / US-053

## Configuração vigente
O projeto usa `vercel.mjs` (export nomeado `config`), configuração programática suportada pela Vercel. O módulo `scripts/security-headers.mjs` monta a política a partir das variáveis do deploy, sem dependências novas nem dados secretos. Não adicionar um vercel.json concorrente.

Na Vercel, mantenha Root Directory apontando para frontend-web (ou a raiz do repositório frontend), framework Vite, saída dist. O arquivo define npm run build e fallback SPA para index.html; arquivos existentes continuam sendo servidos pela Vercel. Rotas desconhecidas chegam à página 404 do React Router.

Configure em **Preview e Production**, antes do próximo deploy:
- `VITE_API_BASE_URL`: URL absoluta HTTPS da API real. Um prefixo de caminho é aceito, mas só a origem/porta entra na CSP. HTTP, valor ausente, credenciais, query, fragmento, curingas e caracteres de injeção são recusados. A URL não é lida do .env local por esse módulo.
- `VITE_USE_MOCK=false`: a aplicação mantém o bloqueio de MSW fora do desenvolvimento.
- `CSP_IMAGE_ORIGINS` (opcional): origens HTTPS de provedores externos de avatar/imagem de campanha, separadas por vírgula. Não amplia script-src/connect-src. Imagens da própria origem, data/blob e da API já são permitidas. Imagens de outros provedores ficam bloqueadas até autorização explícita.

Nenhuma variável é cadastrada automaticamente na conta Vercel. Desenvolvimento com npm run dev e API localhost permanece inalterado; npm run build/preview sozinho não aplica cabeçalhos do host.

## Política
- Scripts: somente self, sem unsafe-inline/unsafe-eval; fontes locais.
- Conexões: self e a origem exata de VITE_API_BASE_URL. A API ainda precisa permitir o CORS correto.
- Estilos: self e unsafe-inline, necessários aos estilos dinâmicos de HeroUI/React Aria e gráficos. A exceção não libera scripts inline.
- Frames, ancestrais, objetos, base e workers bloqueados. Formulários restritos à própria origem; login Axios continua usando connect-src.
- X-Content-Type-Options nosniff, X-Frame-Options DENY, Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy sem câmera/microfone/geolocalização.
- HSTS de um ano no host HTTPS, sem preload/includeSubDomains para não impor política aos subdomínios de terceiros.

Não são adicionados CSP via meta, proxy de API, endpoints ou configurações de backend. JWT no localStorage (F-01) e ausência de revogação remota (F-14) continuam sendo limitações separadas; CSP não resolve essas duas questões.

## Conferir após deploy Preview
Testes locais verificam construção, recusa de origens inseguras e entrada real da configuração; não comprovam os cabeçalhos entregues pelo CDN nem a aplicação da política pelo navegador.

1. Em Network, abra a resposta Document de /login, /campanhas e uma rota interna recarregada; confira os seis cabeçalhos e a origem exata da API na CSP.
2. Confira JS/CSS/assets com MIME correto; faça login, navegue entre páginas lazy, abra menus/modais, gráficos, imagens e exporte CSV. Observe erros CSP no Console e teste API com a sessão real.
3. Tente incorporar o Preview em iframe de outra origem: o navegador deve recusar. Confirme que conexões e scripts de origem não autorizada são bloqueados.
4. Toolbar/scripts injetados pela Vercel podem ser bloqueados: desative a Toolbar para esse Preview se interferir na conferência, em vez de liberar domínios amplos na política do portal.
5. Imagens externas exigem CSP_IMAGE_ORIGINS e novo deploy. Mudança de API também exige novo build/deploy, assim como a variável Vite consumida pelo portal.

Essa conferência permanece pendente até publicação autorizada. Não houve deploy, alteração de .env ou validação visual nesta entrega.

## Referências
- [Configuração programática da Vercel](https://vercel.com/docs/project-configuration/vercel-ts)
- [Cabeçalhos e rewrites da Vercel](https://vercel.com/docs/project-configuration/vercel-json)
- [CSP frame-ancestors](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors)
