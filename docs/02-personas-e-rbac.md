# 02 — Personas e RBAC

## Princípios

1. Todo usuário autenticado pertence a **exatamente uma organização** no MVP.
2. Toda query de dados filtra por `organizationId` do token (nunca confiar no body do cliente).
3. O vistoriador é o usuário mais frequente: telas mobile-first, ações mínimas.
4. Permissões são por **papel** (`role`), não por casa individual no MVP (atribuição de casas ao vistoriador pode ser lista opcional; se vazia, vê todas as casas ativas da org).

## Papéis

### `owner` (Owner / Admin da organização)

Quem paga/gerencia a conta. Usa principalmente a **web desktop**.

**Pode:**

- Gerenciar organização (nome, dados básicos).
- Convidar e desativar usuários (`owner`, `inspector`).
- CRUD completo de casas, itens e responsáveis.
- Atribuir responsável/vistoriador a uma casa.
- Ver painel, relatórios e histórico de vistorias.
- Resolver divergências (repor item, baixar do inventário, marcar recuperado, ajustar estado).
- Iniciar vistoria (se quiser), mas não é o fluxo principal.
- Alterar o **próprio idioma** da interface (`pt-BR` | `en` | `es`).
- Alterar o **próprio tema** da interface (`light` | `dark` | `system`).

**Não precisa no MVP:**

- Escrita de leituras RFID em lote via dispositivo dedicado (isso é do fluxo do vistoriador/leitor).

### `inspector` (Vistoriador)

Quem executa a conferência pós-estadia. Usa principalmente **mobile (web responsiva)**; app nativo na fase 2.

**Pode:**

- Autenticar e ver lista de casas (todas da org ou só as atribuídas, conforme configuração da casa).
- Ver inventário resumido da casa (leitura).
- Iniciar vistoria tipo `checkout`.
- Registrar leituras RFID (manuais no MVP web; via leitor depois).
- Registrar observação / marcar item como danificado durante a vistoria.
- Finalizar vistoria e ver o resultado (ok / faltando / extra).
- Ver histórico das próprias vistorias.
- Alterar o **próprio idioma** da interface (`pt-BR` | `en` | `es`).
- Alterar o **próprio tema** da interface (`light` | `dark` | `system`).

**Não pode:**

- Criar/excluir casas.
- Excluir itens do inventário base.
- Convidar usuários.
- Alterar dados da organização.
- Ver dados de outra organização.

## Matriz de permissões (MVP)

| Recurso / ação | owner | inspector |
| --- | --- | --- |
| Ver painel consolidado | sim | não (só resumo da vistoria) |
| CRUD casas | sim | não |
| CRUD itens | sim | não |
| CRUD usuários | sim | não |
| Ver inventário da casa | sim | sim (leitura) |
| Iniciar/fechar vistoria checkout | sim | sim |
| Registrar leituras RFID | sim | sim |
| Resolver divergências no inventário | sim | não |
| Ver todas as vistorias da org | sim | só as próprias |
| Alterar próprio idioma da UI | sim | sim |
| Alterar próprio tema da UI | sim | sim |

## Autenticação

- Login por e-mail + senha.
- Sessão via **JWT** (access token; refresh opcional na fase 2).
- Claims mínimos: `sub` (userId), `organizationId`, `role`.
- Logout invalida o uso no cliente (blacklist de refresh fica para depois).

## Convites (MVP enxuto)

1. Owner cria usuário com e-mail, nome, `role` e senha temporária **ou** link de convite (escolher uma: no MVP, criação direta com senha temporária é suficiente).
2. Usuário ativo (`active: true`) pode autenticar.
3. Desativar usuário (`active: false`) impede login; vistorias históricas permanecem.

## Casas atribuídas ao vistoriador

- Campo em `houses`: `inspectorIds: ObjectId[]` (opcional).
- Se a lista estiver **vazia**: qualquer `inspector` da org pode vistoriar a casa.
- Se preenchida: só esses inspetores (e qualquer `owner`) podem iniciar vistoria naquela casa.

## Telas por persona (orientação de UX)

| Persona | Telas prioritárias |
| --- | --- |
| owner | Painel, Casas, Itens, Responsáveis/Usuários, Detalhe da casa, Histórico de vistorias, Pendências |
| inspector | Login, Minhas casas, Iniciar vistoria, Leitura/progresso, Resultado, Histórico próprio |

## Fora do MVP

- Papel `cleaner` / limpeza.
- Multi-organização por usuário.
- Permissões granulares por casa além de `inspectorIds`.
- SSO / OAuth.
