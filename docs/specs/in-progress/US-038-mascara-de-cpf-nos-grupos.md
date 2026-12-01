# Especificacao Tecnica: US-038 - Mascara de CPF nos grupos

> Status: In Progress
> Historia de Usuario Relacionada: GH-083
> Responsavel: squad
> Data: 2026-11-30

---

## 1. Contexto & Regras de Negocio

- Ao abrir o diálogo de CPFs, a lista já gravada aparece mascarada e só para leitura.
- O textarea continua sendo a lista nova, em claro, enviada no `PUT`.
- Valor mascarado não volta para o corpo.
- Estados: carregando a lista, lista vazia, lista mascarada e erro ao carregar (o diálogo segue editável).

## 2. Contratos

```typescript
export interface CustomerGroupMembers {
  documents: string[]
}
```

## 3. Integração com a API Backend

- `GET /api/v1/customer-groups/{id}/members` devolve `documents` já mascarados.
- `PUT /api/v1/customer-groups/{id}/members` segue com os 11 dígitos digitados.

## 4. Checklist

- [ ] 1. Cliente do GET
- [ ] 2. Lista somente leitura no diálogo
- [ ] 3. Textarea não recebe a máscara
- [ ] 4. `npm run verify`

## 5. Casos de teste

- [ ] A lista gravada aparece mascarada
- [ ] Salvar envia só o que foi digitado
