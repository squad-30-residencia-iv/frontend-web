# Validação estática e CI — US-048 (F-19/F-24)

`npm run lint` executa ESLint flat config com zero avisos permitidos. `npm run verify` executa TypeScript, lint e Vitest; `npm run build` continua validando tipos e gerando o bundle.

A configuração usa as regras recomendadas de JavaScript, TypeScript e acessibilidade JSX, além de `rules-of-hooks` e `exhaustive-deps` como erros. As regras de hooks não possuem exceções locais nem comentários de supressão. São ignorados dependências, dist, coverage e o worker gerado pelo MSW.

Exceções específicas e justificadas da configuração:

- `no-noninteractive-tabindex` permite `role="region"`: as regiões nomeadas de tabelas usam foco para permitir rolagem horizontal pelo teclado.
- `aria-role` valida elementos DOM; ignora a prop de componentes não DOM, pois `role` também representa o papel analista/gestor no domínio. Não equivale a permitir papéis ARIA inválidos em HTML.

As correções preservam a memoização da informação do wizard (validador recebe apenas information), a assinatura das campanhas locais e a atualização por useSyncExternalStore. Campos de modais não forçam autoFocus; o modal gerencia o foco inicial e os formulários continuam focando erros de validação. Os checkboxes de escopos possuem nome acessível explícito. Sanitização de caminhos e substituição de espaços mantêm as regras anteriores.

O workflow Standard executa npm ci, auditoria de dependências de produção com limite high, verify e build. A instalação deste bloco usou ignore-scripts para não reconfigurar o Git local. Na US-050, prepare foi removido: hooks são instalados explicitamente por npm run hooks:install; verify bloqueia falhas, enquanto PROJECT_STATE sem mudança apenas avisa.

ESLint 9 foi mantido por compatibilidade declarada do eslint-plugin-jsx-a11y 6.10.2; não foi forçado peer dependency de ESLint 10. O npm informa descontinuação da série 9, portanto a migração depende de suporte do plugin. O CI usa Node 20; as ferramentas atuais exigem Node 20.19+ ou uma linha suportada como 22.13+. O Node 23.3 local emite avisos de engine já existentes; os comandos foram executados e verificados.

A auditoria motivou o patch do React Router 7.18.4 para 7.18.7, sem mudar rotas ou API. Na US-051, o ws transitivo de desenvolvimento foi atualizado de 8.22.0 para 8.23.1, dentro da faixa ^8.18.0 aceita pelo jsdom; nenhuma dependência direta foi adicionada. A auditoria completa passou sem vulnerabilidades. A checagem do CI usa omit=dev. Não houve atualização forçada de dependências.

O arquivo `tatus --short` continha somente saída acidental de git log e foi removido. Nenhuma regra genérica proíbe arquivos sem extensão, que podem ser legítimos.

Referências: [typescript-eslint](https://typescript-eslint.io/getting-started/), [dependências de hooks](https://react.dev/reference/eslint-plugin-react-hooks/lints/exhaustive-deps). Resultados finais na spec `completed/US-048-lint-ci-higiene.md`.
