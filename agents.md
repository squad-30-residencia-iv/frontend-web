# 🤖 Project Agent Guide (agents.md) - Frontend

Este documento define as instruções universais para assistentes de Inteligência Artificial (Cursor, GitHub Copilot, Claude, ChatGPT, etc.) que atuarem neste repositório.

---

## 🏛️ 1. Contexto e Diretrizes Arquiteturais

- **Tecnologia Principal:** React, TypeScript, Tailwind CSS.
- **Metodologia:** Spec-Driven Development (SDD).
- **Premissa Central:** Nenhum componente, hook ou integração deve ser gerado sem uma especificação prévia aprovada em `docs/specs/in-progress/`.
- **Determinismo Técnico:** Todo o código submetido tem de compilar sem erros de tipos e passar na suíte de validação (`npm run verify`).
- **Padrões de Código:**
  - Tipagem estrita com TypeScript (evitar o uso de `any`).
  - Componentes funcionais limpos, isolados e reutilizáveis.
  - Validações de esquemas de dados em tempo de execução quando aplicável.
- **Organização de Componentes:**
  - Manter páginas em `src/pages/` e componentes React em arquivos `.tsx`.
  - Organizar componentes exclusivos por tela/funcionalidade em `src/components/<funcionalidade>/`, com pastas em minúsculas: `login`, `campaigns`, `vouchers`, `reports`.
  - Reservar `src/components/shared/` para componentes realmente usados por várias telas. Antes de criar um componente, verificar se já existe um compartilhado adequado; mover para `shared` apenas quando houver reutilização real, sem duplicar componentes.
  - Manter o CSS junto ao componente correspondente e atualizar todos os imports ao mover arquivos. Aplicar esta organização nas próximas telas e refatorações.

---

## 🔄 2. Ciclo Operacional SDD

Qualquer assistente que iniciar uma sessão deve seguir este fluxo:

1. **Início da Sessão (`resume-session`):**
   - Ler `docs/PROJECT_STATE.md` para verificar pendências.
   - Criar a especificação em `docs/specs/in-progress/US-[ID]-[nome].md`.
   - **Proibição:** Não implementar código de produção nesta etapa; foque-se na modelação de tipos e no checklist.

2. **Implementação da Spec (`implement-spec`):**
   - Seguir a ordem: Tipos/Interfaces $\rightarrow$ Componentes Visuais $\rightarrow$ Hooks/Integrações $\rightarrow$ Testes.
   - Executar o comando de validação (`npm run verify`).

3. **Fechamento e Memória (`save-session`):**
   - Mover o ficheiro para `docs/specs/completed/`.
   - Atualizar `docs/PROJECT_STATE.md`.
   - Propor mensagem semântica de commit (ex.: `feat(ui): ...`).

---

## 🧰 3. Catálogo de Skills (Área Extensível)

### [Skill] Validação Técnica e Testes

- Para verificar integridade antes de qualquer push:
  ```bash
  npm run verify
  ```

O verify executa TypeScript, ESLint (zero avisos) e testes. Configuração em eslint.config.js; não suprimir regras de hooks para contornar dependências. Detalhes em docs/FRONTEND_LINT.md.

### [Skill] Padrão de Estilização e Componentes

- Usar classes CSS semânticas em kebab-case no JSX, com estilos em arquivos CSS ao lado da página ou componente e importados por ele. Este é o padrão para novas telas e refatorações.
- Prefixar estilos de página com seu domínio: `.login-page`, `.login-card`, `.campaign-header`, `.voucher-card`. Componentes compartilhados usam seu próprio nome: `.brand-icon`, `.campaign-illustration`.
- Usar classes do tema Tailwind no JSX, como `bg-canvas`, `text-ink`, `bg-brand` e os utilitários da HeroUI (`bg-accent`, `bg-surface`). Evitar estilos inline.
- Organizar o CSS por estrutura, elementos, estados (`:hover`, `:focus`, `:focus-visible`, `:active`, `:empty`) e media queries. Preservar acessibilidade, valores visuais e breakpoints nas refatorações.
- Manter em `src/styles.css` apenas estilos globais, reset e tema existentes. Estilos de componentes compartilhados não devem depender de seletores de uma página.
- Manter fidelidade aos contratos e protótipos de interface.

### [Skill] Tema de cores

- Registrar a paleta do portal em `src/styles.css`, no bloco `@theme`, com prefixo `--color-`. Isso gera as classes Tailwind. Não criar `tailwind.config.ts`.
- Não redeclarar no `@theme` nomes que a HeroUI já usa: `--color-surface`, `--color-muted`, `--color-success`, `--color-warning` e `--color-warning-soft`.
- Para a biblioteca seguir a mesma paleta, apontar no `:root` os tokens de origem: `--background`, `--foreground`, `--surface`, `--muted`, `--border`, `--accent`, `--danger`, `--success`, `--warning` e `--focus`.

### [Skill] Layout do portal e navegação

- Telas autenticadas usam `PortalLayout` (`src/components/layout/`). Informe `activeSection` (`home`, `campaigns`, `vouchers`, `reports`, `audit`, `registry`, `applications`, `customerGroups`) para destacar o item da Sidebar.
- Os itens e rotas da Sidebar vivem em `components/layout/navigation.ts`. Novas seções entram ali; rotas ainda sem tela usam `SectionPlaceholderPage`.
- Item restrito a um papel declara `roles` no `navigation.ts` e a Sidebar mostra só `visibleNavigation(role)` (sem sessão, só os itens sem `roles`). Esconder o item não basta: a página também confere o papel e, para quem não pode, mostra "Acesso restrito" dentro do `PortalLayout`, sem chamar a API.
- A Sidebar navega com `navigate()`. Telas com alterações não salvas passam `onNavigate(path)` ao `PortalLayout` para confirmar antes de sair.
- A Home tem cabeçalho próprio (`HomeGreeting`) e não usa o `PageHeader` das páginas internas.
- O usuário exibido vem da sessão (`AuthContext`). O nome é `profile.name` do login (`toAuthUser`); a Home usa a primeira palavra e a Sidebar o nome inteiro. Uma sessão antiga no `localStorage` continua com o valor gravado até um novo login. Sem sessão, a interface usa identidade neutra; não há usuário demonstrativo nem papel de gestor implícito. Papéis de ações são explícitos e aceitam null. O avatar é o `UserAvatar` de `components/shared/`. O rótulo do papel sai de `formatPortalRole`: analista, gestor e administrador.
- Com `VITE_USE_MOCK=false`, o cliente chama `VITE_API_BASE_URL` direto (origens separadas; o CORS da API libera a origem do portal). O token vai no `Authorization`. Login: `POST /api/v1/auth/login`. Sair só limpa o `localStorage`.
- Home e gerenciamento pedem `GET /api/v1/campaigns?networkId=` com o `networkId` da sessão (`services/campaigns.ts`). Sem rede, a lista fica vazia e a rota não é chamada. Quantidade é `totalVoucherLimit`. A barra é a parcela do limite já confirmada ou reservada (`issuedVouchers` + `reservedVouchers`).
- Com `networkId`, o fim do assistente grava o rascunho: `POST /api/v1/campaigns` e os `PUT` de itens, quantidades, público, validade, restrições, condições, uso no resgate (`/redemption-targets` e `/redemption-windows`, listas vazias = uso de hoje) e, no lote, `PUT /customer-groups` (`saveCampaignDraft`). O assistente tem seis etapas: a 5 é **Uso do voucher** e a 6 a revisão. O id fica em `portal-campaigns:creation-api-id:v1` e a nova tentativa não faz outro `POST`. Sem sessão, os testes seguem em `createCampaign`. O administrador, sem rede, não chama a API.
- Campanha nova: início da vigência = minuto atual do navegador (`localDateTimeValue`); fim começa vazio. Continuar recusa início anterior ao momento atual. Edição de rascunho já gravado na API (`/campanhas/{id}/editar`) não aplica essa trava.
- Seletores: `GET /categories?activeOnly=true`, `GET /products?activeOnly=true` e lojas por `GET /regions?networkId=` mais `GET /establishments?regionId=`, com os canais de cada loja (`services/catalog.ts`). O escopo vai no `PUT /scopes` (`scopeBody`): rede com os canais dela, ou cada loja só com os canais escolhidos que ela opera.
- Um id no formato Guid abre o detalhe por `GET /api/v1/campaigns/{id}`. `App` passa o papel da sessão (`sessionCampaignRole`: `analista` → `analyst`, `gestor` → `manager`). Rascunho e analista chamam `POST .../submit`; pendente e gestor chamam `POST .../approve` ou `.../reject`. A tela mostra o status devolvido. Analista e gestor pausam ativa (`POST .../pause`) e encerram ativa/pausada (`POST .../end`), com confirmação e status devolvido pelo servidor. Não há retomada. Analista e gestor veem **Editar rascunho** no rascunho (rota `/campanhas/{id}/editar`, `CreateCampaignPage` com `campaignId`) e **Duplicar** fora dele (`DuplicateCampaignDialog`, D6). Salvar uma campanha que já existe chama `PUT /campaigns/{id}` antes dos demais `PUT`. Ids locais continuam no repositório e na matriz da US-016. O detalhe mostra confirmados, reservas, utilizados/expirados e lista recente via API. Com `networkId`, vouchers, histórico, relatórios e auditoria leem a API (`services/vouchers`, `reports`, `audit`); sem rede autenticada, lista vazia; testes isolados sem Auth usam o mock local. Os testes usam o MSW (`portalReads`).
- Em páginas que carregam dados no `useEffect`, não coloque nas deps uma função recriada a cada render (`const resolve = load ?? (() => …)`). Resolva o loader **dentro** do efeito e dependa só de `loadX`, `networkId`/`user` e `attempt` — senão o cleanup cancela o fetch em loop (loading infinito).
- Páginas internas usam `React.lazy`/`import()` na tabela de rotas, com `RouteContent` (Suspense e recuperação de falha). Evitar imports estáticos de páginas e de serviços grandes na entrada: o Guid das rotas vem de `services/campaignId.ts`; `services/campaigns` reexporta por compatibilidade. A ilustração do login é o asset SVG em `src/assets`.
- Rotas do portal são declaradas em `src/navigation/routes.tsx`, com React Router v7 (`BrowserRouter` no `App`, `useRoutes`, `Outlet` e `useParams`). As páginas recebem o id por prop, com Guid validado antes da API de campanhas. O wildcard mostra `NotFoundPage`; `/` e `/login` são entradas públicas explícitas. Helpers `navigate`/`replaceRoute` delegam ao Router pelo `NavigationBridge`, sem PopStateEvent sintético. Links internos preservam Ctrl/Cmd/Shift/Alt. Estado de UI usa `readNavigationState` (location.state/compatibilidade legada); não sobrescrever metadados do Router com replaceState(null).
- `/cadastros` é só do administrador (`RegistryPage`, componentes em `components/registry/`, chamadas em `services/registry.ts`). Abas Hierarquia (rede → regiões → lojas) e Catálogo (categorias → produtos), com ativos e inativos. Inativar é sempre o `DELETE`, com confirmação que avisa a cascata; o `PUT` mantém o status ou reativa (`isActive: true`), nunca envia `false`. Recusas da API viram mensagem por `problemMessage`/`toProblemError` (`services/problemDetails.ts`), também usado em `services/campaigns.ts`.
- O MSW dos cadastros (`mocks/handlers/registry.ts`) guarda estado entre chamadas e é zerado no `test/setup.ts`. Ele também atende os seletores da campanha (categorias, produtos, regiões e lojas ativas).
- `/aplicacoes` lista as redes ativas (`GET /api/v1/networks`) e usa os escopos `campaigns:read`, `vouchers:issue` e `vouchers:redeem`.
- `/grupos` é só do administrador (`CustomerGroupsPage`, `services/customerGroups.ts`). Lista a rede com `GET /customer-groups?networkId=` **sem** `activeOnly` (com `false` a API devolve só inativos). Criar é `POST`; inativar é `DELETE`; reativar é `PUT` `{ name, isActive: true }`; CPFs entram no `PUT /{id}/members` (substitui a lista; textarea vazia apaga os membros). No assistente, lote com rede chama `POST /preview` e grava `PUT /campaigns/{id}/customer-groups`. A revisão avisa que os vouchers são gerados no início da vigência (`campaignPersistNotices`); o portal não emite.
- No assistente, etapa já passada no stepper, item completo do resumo e **Editar** da revisão abrem aquela etapa sem revalidar. O resumo junta alvos, benefício e quantidade em **Alvos, benefícios e quantidade**.

- Antes de gravar o wizard pela API, `campaignPersistBlocker` recusa teto percentual, lote sem grupos (ou com teto estourado), múltiplas restrições e benefícios extras. Não descartar campos sem suporte no DTO; salvar rascunho local continua disponível.

- Campanhas: `services/campaigns.ts` é a fachada pública; implementação em `services/campaigns/` por responsabilidade. A criação compõe formulários com `useCampaignWizard`, `useWizardState` e `useEditableCampaign`. Helpers comuns: `lib/guards.ts`, `lib/csv.ts`, `services/campaignId.ts` e `services/problemDetails.ts`; não duplicar guard, Guid, CSV ou interpretação de erros.

- Referência local da integração US-023: ler ../backend-api sem alterar o backend. Campanhas retornam status efetivo; a UI usa o status recebido para liberar ações, sem recalcular saldo. Mocks refletem EffectiveStatus e BusinessTime locais. Status HTTP desconhecidos devem ser recusados, nunca convertidos silenciosamente em Draft.
