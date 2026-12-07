# Portal de Campanhas — frontend-web

React, TypeScript, Vite, HeroUI e Tailwind. Execute os comandos dentro de frontend-web, não no repositório pai.

## Executar

Use Node compatível com as ferramentas (20.19+ ou 22.13+ nas respectivas linhas suportadas; veja o lockfile).

~~~powershell
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
~~~

Configure .env conforme o ambiente: VITE_USE_MOCK=true para MSW ou false com VITE_API_BASE_URL para API. Não versione .env. Veja [documentação](docs/README.md) e o [estado vigente](docs/PROJECT_STATE.md). O backend é um projeto separado; não é iniciado por npm run dev.

## Validar

~~~powershell
npm run verify
npm run build
npm run docs:generate
npm run docs:check
~~~

Verify executa tipos, lint e testes; CI também verifica dependências de produção e build. Os índices são gerados do código/specs; contratos completos continuam nos serviços e schemas.

## Hooks locais opcionais

Instalar dependências não altera a configuração Git. Para ativar explicitamente no clone correto:

~~~powershell
npm run hooks:install
~~~

O instalador configura apenas core.hooksPath local e a permissão de execução do hook. Pre-push bloqueia falha do verify; documentação sem mudança ou histórico indisponível gera apenas aviso. Não é preciso alterar PROJECT_STATE em todo commit. Quem já tinha hooks instalados mantém a configuração anterior; esta entrega não muda o Git local automaticamente.

## Contribuir

Deploy na Vercel: confira [segurança e variáveis do host](docs/VERCEL_SECURITY.md) antes de publicar; VITE_API_BASE_URL deve ser HTTPS nos ambientes hospedados.

Instruções em [agents.md](agents.md), índice de [specs](docs/specs/README.md) e [documentação](docs/README.md). Preserve contratos, padrões visuais e testes. Histórico em docs/archive e specs/archive é referência temporal, não estado atual.
