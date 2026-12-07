# US-054 — Validação das respostas de aplicações satélite (F-04)

## Escopo
Concluir a validação runtime ainda ausente em services/satellite.ts. Redes já vêm de fetchNetworks. Conferidos SatelliteAppsController e SatelliteAppModels do backend, somente para leitura.

## Requisitos
- Receber dados HTTP como unknown e validar listagem, criação, inativação e rotação antes de entregar à UI.
- Validar campos obrigatórios, escopos conhecidos, status booleano e data. Adaptar isActive do contrato para active da UI, mantendo compatibilidade com mocks existentes.
- Não aceitar lista parcialmente inválida nem aplicações de outra rede na consulta filtrada.
- Rejeitar segredo ausente/vazio sem ecoar dados ou persistir segredo; remover campos extras das aplicações retornadas.
- Preservar endpoints, permissões, confirmação e feedback; sem backend, commit ou push.
- Testes MSW para sucesso e falhas de contrato; verify/build e documentação.

## Resultado
- Services/satellite recebe unknown e entrega modelos validados/sem campos extras. Escopos do tipo e do parser centralizados em types/satellite.
- Contrato conferido em SatelliteAppModels, SatelliteAppsController e SatelliteScopes; active/isActive adaptados, sem alteração de rotas/backend.
- 24 testes MSW novos para lista vazia, contrato inválido, rede, alias de status e respostas de mutações.
- npm run verify aprovado: tipos, lint e 587 testes em 60 arquivos.
- npm run build aprovado; avisos existentes de anotação PURE do Zod.
- Guia APPLICATIONS e PROJECT_STATE atualizados. Sem persistência nova de segredo, commit ou push; alterações anteriores da Vercel preservadas.
- Testes usam MSW, sem nova homologação manual contra API real. A validação da resposta não desfaz mutação já gravada pelo servidor; conferir estado antes de repetir.
