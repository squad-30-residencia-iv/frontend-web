# Especificacao Tecnica: US-042 - Alertas de segurança do Vite e do Vitest

> Status: Completed
> Historia de Usuario Relacionada: item F-06 da auditoria (cadeia de dependências de desenvolvimento)
> Responsavel: Gabriel Torres
> Data: 2026-11-30

---

## 1. Contexto & Regras de Negocio

Fatia 4 da fila da auditoria alinhada em 2026-11-30. O `npm audit` acusava 6 alertas, todos em dependências de desenvolvimento (nada vai para o pacote do portal):

| Pacote | Gravidade | Alerta | Correção |
|---|---|---|---|
| `vitest` 3.2.7, `@vitest/mocker` | crítica, moderada | Leitura de arquivo fora da pasta e injeção de código por mock manual sem autenticação | `vitest` 4.1.12 (versão maior) |
| `tinypool` (do Vitest 3) | crítica | Poluição de protótipo que leva a execução remota | sai da árvore: o Vitest 4 não o usa |
| `vite` 7.3.6 (`launch-editor`) | alta | Execução de comando pelo editor no Windows | `vite` 7.3.8 (mesma versão maior) |
| `follow-redirects`, `source-map-js` | alta | Credenciais em redirecionamento; negação de serviço | `npm audit fix` |

- **Vitest 4.1.12, e não 5.1.2:** é a menor versão que fecha os três alertas do Vitest (uma versão maior de salto em vez de duas). A linha 4 continua mantida (tag `V4`). A configuração atual (`environment`, `setupFiles`, `maxWorkers`, tempos) vale no Vitest 4 sem mudança.
- Sem mudança de código do portal.

---

## 2. Contratos de Dados (Interfaces TypeScript / Schemas)

Sem mudança.

---

## 3. Integração com a API Backend

Sem mudança.

---

## 4. Checklist de Implementação

- [x] 1. `vitest` 4.1.12 e `vite` ^7.3.8 no `package.json` e no `package-lock.json`
- [x] 2. `npm audit fix` para as transitivas
- [x] 3. `npm audit` sem alertas
- [x] 4. `npm run verify` e `npm run build`

---

## 5. Casos de Teste Essenciais

- [x] `npm audit`: 0 vulnerabilidades.
- [x] A suíte inteira passa no Vitest 4 (47 arquivos, 446 testes), sem aviso de configuração obsoleta.
- [x] `npm run build` gera o pacote com o Vite 7.3.8. O aviso de tamanho de pacote já existia e é do F-09, da fatia 5.
