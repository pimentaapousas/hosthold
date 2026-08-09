# 01 — Visão do produto

## Problema

Donos e gestores de casas de temporada (Airbnb e similares) perdem patrimônio entre estadias: itens somem, quebram ou são trocados de lugar sem registro. A conferência manual é lenta, incompleta e difícil de auditar.

O equipamento RFID permite ler rapidamente o que está na casa no momento do check-out. Falta um sistema que:

1. Guarde o inventário esperado de cada casa.
2. Receba as leituras da vistoria pós-estadia.
3. Compare esperado × encontrado e gere relatório de divergências para o dono.

## Proposta de valor

**HostHold** é um SaaS multi-dono para inventário e conferência de bens em casas de aluguel por temporada.

- O **dono** cadastra casas, itens e tags RFID; acompanha relatórios e pendências.
- O **vistoriador** (usuário mais frequente) executa a conferência no check-out, preferencialmente no celular.
- O **leitor RFID** (fase seguinte) alimenta a sessão de vistoria com as tags encontradas.

## Personas

| Persona | Necessidade principal |
| --- | --- |
| Dono / gestor da organização | Saber o inventário atual, valor estimado e o que faltou ou danificou após cada estadia |
| Vistoriador | Concluir a conferência rápido no mobile, com pouca digitação |
| (Futuro) Operação / limpeza | Receber lista do que precisa repor antes da próxima entrada |

## Glossário

| Termo | Significado |
| --- | --- |
| Organização | Conta do dono/empresa; isola todos os dados (multi-tenant) |
| Casa | Imóvel cadastrado com inventário próprio |
| Item | Bem do inventário (TV, jogo de cama, etc.), opcionalmente com tag RFID |
| Tag RFID | Identificador único da etiqueta colada no item, dentro da organização |
| Vistoria | Sessão de conferência (no MVP: tipo check-out) |
| Divergência / finding | Resultado da comparação: item ok, faltando, extra ou danificado |
| Responsável | Pessoa vinculada à verificação da casa (pode ser o próprio vistoriador) |

## Escopo do MVP (fase atual de produto)

**Inclui (produto/docs + base para implementação):**

- Multi-tenant por organização.
- Papéis: Owner/Admin e Vistoriador.
- CRUD de casas, usuários/responsáveis e itens (com campo de tag RFID).
- Vistoria de **check-out**: iniciar, registrar leituras, fechar, gerar divergências.
- Painel do dono com patrimônio, cobertura RFID e itens em atenção.
- API + MongoDB como fonte da verdade (substituir `localStorage` do protótipo Vue).
- **Multi-idioma na UI** (`pt-BR`, `en`, `es`) com troca pelo usuário — negócio internacional.
- **Tema claro/escuro** (`light` / `dark`, com opção de seguir o sistema) com troca pelo usuário.

**Não inclui no MVP:**

- App nativo (iOS/Android).
- Vistoria de check-in ou periódica.
- Integração com calendário Airbnb / PMS.
- Fotos anexadas à divergência.
- Usuário em múltiplas organizações.
- Faturamento / planos comerciais automatizados.
- Tradução automática do conteúdo cadastrado (nomes de itens/casas) nem multi-moeda.

## Estado atual do código

Existe um protótipo Vue 3 em [`frontend/`](../frontend/) com casas, responsáveis e itens persistidos em `localStorage` ([`frontend/src/stores/inventario.js`](../frontend/src/stores/inventario.js)). A API ficará em [`api/`](../api/). Serve para validar UX de cadastro; **não** é a arquitetura de produção.

## Métricas de sucesso (MVP)

- Dono consegue cadastrar casas e inventário com tags em menos de um dia de operação piloto.
- Vistoriador conclui uma conferência de check-out e o dono vê faltantes/extras no mesmo dia.
- Tag RFID não se repete dentro da mesma organização.
- Dados de um dono nunca aparecem na conta de outro.
