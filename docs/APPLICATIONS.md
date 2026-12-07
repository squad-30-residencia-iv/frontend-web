# Aplicações satélite

`/aplicacoes` é restrita ao papel real `administrador`. Sidebar e rota respeitam esse papel; não usar o nome antigo admin como contrato de sessão. Analista/gestor não recebem acesso.

A página compõe a interface; `useApplications` coordena rede, consultas, modais e mutações. Redes ativas vêm de `fetchNetworks`; aplicações e ações usam `services/satellite.ts`. Criar, inativar e rotacionar segredo mantêm confirmação quando aplicável, loading e feedback.

O segredo é mostrado na criação/rotação e removido ao fechar; a listagem não expõe segredos antigos. Não salvar credenciais em documentação ou logs. Escopos permitidos são definidos em `types/satellite.ts` e nas opções do formulário.

Fontes: [página](../src/pages/ApplicationsPage.tsx), [hook](../src/components/satellite/useApplications.ts), [serviço](../src/services/satellite.ts), [rotas](ROUTING.md) e [specs](specs/README.md).

## Respostas da API — F-04 / US-054

O serviço recebe unknown e valida os campos consumidos antes de entregar dados à tela: identificadores não vazios, nome, Client ID, rede, escopos conhecidos, status booleano e data ISO interpretável. Os escopos do tipo e do parser vêm da mesma lista em types/satellite.ts. Mantidos os IDs opacos dos mocks existentes; a API real usa Guid.

O DTO SatelliteAppItemResponse fornece isActive e o alias active; o parser aceita o campo canônico ou o alias e rejeita valores conflitantes. Campos extras não são repassados para o modelo da UI, inclusive eventuais segredos indevidamente presentes na listagem.

Listas vazias são válidas. Listas malformadas, parcialmente inválidas ou contendo aplicações de outra rede falham por inteiro, ativando o estado de erro com recuperação já existente. Criação exige aplicação válida da rede solicitada e clientSecret não vazio; inativação exige o mesmo ID e status inativo; rotação exige clientSecret válido. Mensagens de contrato não reproduzem o payload nem o segredo.

Não há repetição automática de mutações: se o servidor gravar e devolver resposta inválida, o front mostra erro sem alegar sucesso. Confira o estado da aplicação antes de repetir criação/rotação; a validação no cliente não desfaz a gravação no servidor. Segredos continuam sendo exibidos apenas na criação/rotação, sem persistência nova.

Endpoints, permissões, seleção de redes via fetchNetworks e componentes da página foram preservados. Conferido o contrato no backend local sem alterá-lo; testes HTTP usam MSW.
