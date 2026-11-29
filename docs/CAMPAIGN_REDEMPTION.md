# US-034 — Uso do voucher (restrições no resgate)

Issue: frontend-web#59. Spec: [specs/completed/US-034-restricoes-no-resgate.md](specs/completed/US-034-restricoes-no-resgate.md). Backend: backend-api GH-070.

## O que a etapa faz

O assistente ganhou a etapa **Uso do voucher** (5), entre **Escopo e canais** (4) e **Revisão** (agora 6). As etapas anteriores dizem como o cliente **ganha** o voucher; esta diz como ele **usa** o voucher depois. Nada é obrigatório: em branco, o uso fica como hoje.

- **Onde o voucher pode ser usado:** seletores de **Categorias de uso** e **Produtos de uso**, com o mesmo catálogo da etapa 2. Vazio = os mesmos produtos ou categorias da concessão. Até 1.000 no total.
- **Quando o voucher pode ser usado:** janelas com os dias em que começam e os horários de início e fim, no fuso da rede. Vazio = qualquer dia e horário. Até 14 janelas; no limite, o botão **Adicionar janela +** some.
- **Janela que vira a noite:** fim antes do início (ex.: sexta 22:00–01:59) é aceita e mostra "Esta janela passa da meia-noite e termina no dia seguinte.". Vale sexta à noite e sábado até 01:59.
- **Validação:** cada janela precisa de ao menos um dia e das duas horas. O Continuar foca o primeiro campo inválido.

## Etapa 3

Os painéis passaram a dizer o que cada regra faz: **Condições para ganhar o voucher** (`PUT /conditions`) e **Valor da compra para usar o voucher** (`PUT /usage-restrictions`). Não há um segundo mínimo.

## Gravação e leitura

- `saveCampaignDraft` envia, depois do `PUT /usage-restrictions`, o `PUT /redemption-targets` (`redemptionTargetsBody`) e o `PUT /redemption-windows` (`redemptionWindowsBody`). Sempre: lista vazia limpa o que havia.
- `campaignToDraft` relê `redemptionTargets` e `redemptionWindows` do `GET`. Produto de uso gravado só por código avisa que será removido ao salvar.
- Rascunho local e campanhas locais antigas, sem `redemption`, abrem com as listas vazias.

## Revisão e detalhe

Bloco **Uso do voucher** com **Onde usar** ("Mesmos produtos da concessão" ou "Categoria: Mochilas · Produto: …") e **Quando usar** ("Qualquer dia e horário", "Sábado e domingo, 08:00–12:00", "Sexta, 22:00–01:59 (vira a noite)"). No detalhe de um Guid, os nomes vêm de `GET /categories` e `GET /products` ativos, buscados só quando há alvo de resgate; sem nome, aparece o código ou "item não encontrado no catálogo".

## Fora desta entrega

Motor de resgate no front, PDV, contrato da API, obrigatoriedade da etapa e lista colada de códigos para os produtos de uso.
