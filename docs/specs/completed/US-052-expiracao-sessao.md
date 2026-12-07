# US-052 — Sessão reativa à expiração (F-12)

## Escopo
- Invalidar a sessão ao vencer o JWT, sem depender de requisição HTTP.
- Revalidar ao retornar à aba e sincronizar logout/alteração de sessão entre abas.
- Preservar retorno seguro ao login; limpar timers/listeners ao desmontar ou trocar sessão.
- Limitar timers ao intervalo suportado pelo navegador; sem refresh ou logout remoto fictício.

## Aceite e validação
- Testar expiração, retorno à aba, eventos de storage, tokens longos e limpeza dos timers.
- Executar verify/build; atualizar guia e estado atual. Backend intocado.

## Resultado
- Implementado no AuthProvider, reutilizando tokenStorage e redirect seguro.
- Cinco testes novos: expiração sem HTTP/retorno, foco, logout entre abas, renovação entre abas e token longo/limpeza.
- npm run verify: tipos, lint e 550 testes em 59 arquivos aprovados.
- npm run build aprovado (avisos existentes de anotação PURE do Zod).
- Sem backend, commit ou push; sem refresh/revogação remota.
