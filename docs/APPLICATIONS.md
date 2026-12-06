# Aplicações satélite

`/aplicacoes` é restrita ao papel real `administrador`. Sidebar e rota respeitam esse papel; não usar o nome antigo admin como contrato de sessão. Analista/gestor não recebem acesso.

A página compõe a interface; `useApplications` coordena rede, consultas, modais e mutações. Redes ativas vêm de `fetchNetworks`; aplicações e ações usam `services/satellite.ts`. Criar, inativar e rotacionar segredo mantêm confirmação quando aplicável, loading e feedback.

O segredo é mostrado na criação/rotação e removido ao fechar; a listagem não expõe segredos antigos. Não salvar credenciais em documentação ou logs. Escopos permitidos são definidos em `types/satellite.ts` e nas opções do formulário.

Fontes: [página](../src/pages/ApplicationsPage.tsx), [hook](../src/components/satellite/useApplications.ts), [serviço](../src/services/satellite.ts), [rotas](ROUTING.md) e [specs](specs/README.md).
