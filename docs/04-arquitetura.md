# 04 — Arquitetura

## Visão geral

Sistema SaaS multi-tenant: clientes (web dono, web mobile vistoriador, futuro app nativo e leitor RFID) consomem **uma API Node** que persiste em **MongoDB**. A lógica de negócio vive no backend; o front Vue atual é cliente.

**Como implementar no código, Git, commits e testes:** [`08-padroes-de-engenharia.md`](08-padroes-de-engenharia.md).

```mermaid
flowchart LR
  subgraph clients [Clientes]
    WebOwner[Web_Dono]
    WebMobile[Web_Mobile_Vistoriador]
    AppFuturo[App_Nativo_Futuro]
    LeitorRFID[Leitor_RFID]
  end
  subgraph backend [Backend]
    API[API_Node]
    Auth[Auth_JWT]
    Mongo[(MongoDB)]
  end
  WebOwner --> API
  WebMobile --> API
  AppFuturo --> API
  LeitorRFID -->|"leituras_checkout"| API
  API --> Auth
  API --> Mongo
```

## Componentes

| Componente | Responsabilidade |
| --- | --- |
| Vue 3 + Vue Router | UI web (dono e vistoriador responsivo) |
| API Node (Express ou Nest) | REST, validação, RBAC, regras de vistoria |
| Auth JWT | Identidade + `organizationId` + `role` |
| MongoDB | Persistência multi-tenant |
| Leitor RFID | Dispositivo que envia tags para a sessão de vistoria (fase RFID) |

## Multi-tenancy

- Isolamento por **`organizationId`** em todas as coleções de negócio.
- Middleware da API injeta o tenant a partir do JWT; repositórios sempre filtram por ele.
- Índices compostos começam por `organizationId` nas consultas frequentes.

```mermaid
flowchart TB
  Request[Request_HTTP] --> JwtMiddleware[JWT_Middleware]
  JwtMiddleware --> TenantContext[Context_org_role_user]
  TenantContext --> Controllers[Controllers]
  Controllers --> Services[Services_regras]
  Services --> Repos[Repositories]
  Repos -->|"filter organizationId"| Mongo[(MongoDB)]
```

## Camadas da API (sugerido)

```
api/src/modules/
  auth/          login, me
  organizations/ dados da conta
  users/         convites e gestão
  houses/        casas
  items/         inventário
  inspections/   vistorias + leituras + fechamento
  reports/       painel agregados
```

Layout do monorepo (`frontend/` + `api/`): [`08-padroes-de-engenharia.md`](08-padroes-de-engenharia.md).

- Controllers: HTTP e DTO.
- Services: regras de negócio ([`03-regras-de-negocio.md`](03-regras-de-negocio.md)).
- Repositories: acesso Mongo (Mongoose ou driver nativo).

Detalhe de pastas por módulo, definição de pronto e testes de backend: [`08-padroes-de-engenharia.md`](08-padroes-de-engenharia.md).

## Integração RFID

### Fase atual (antes do equipamento)

- Cadastro de `tagRfid` nos itens (web).
- Na vistoria, entrada **manual** de tag ou botão “simular leitura” (dev/piloto).

### Fase com equipamento

```mermaid
sequenceDiagram
  participant V as Vistoriador
  participant App as App_ou_Web
  participant L as Leitor_RFID
  participant API as API_Node
  participant DB as MongoDB

  V->>App: Inicia vistoria checkout
  App->>API: POST /inspections
  API->>DB: inspections em_andamento
  L->>App: Stream ou lote de tags
  App->>API: POST /inspections/:id/readings
  API->>DB: Atualiza readings
  V->>App: Finaliza
  App->>API: POST /inspections/:id/close
  API->>DB: Diff, findings, atualiza items
  API->>App: Resultado da conferência
```

- O leitor **não grava inventário**; só envia leituras para a vistoria aberta.
- Autenticação do dispositivo: token do usuário logado no app **ou** device token ligado à org (decidir na implementação RFID; default: usuário autenticado).

## Frontend

- Trocar [`frontend/src/stores/inventario.js`](../frontend/src/stores/inventario.js) (`localStorage`) por cliente HTTP da API.
- Manter rotas atuais de cadastro; acrescentar fluxos de vistoria e login.
- UI do vistoriador: rotas mobile-first (`/vistorias`, `/casas/:id/vistoria`).
- **i18n:** textos da UI via catálogo (`pt-BR`, `en`, `es`); seletor de idioma no login e na área logada; preferência persistida em `users.locale` (e no dispositivo antes do login).
- **Tema:** CSS variables / data-theme (`light` | `dark` | `system`); seletor no login e na área logada; preferência persistida em `users.theme` (e no dispositivo antes do login).

## Segurança

- HTTPS em produção.
- Senhas com hash (bcrypt/argon2).
- Rate limit no login.
- Validação de entrada (Zod/Joi/class-validator).
- CORS restrito aos domínios do front.
- Nunca aceitar `organizationId` do body para escopo de tenant.

## Observabilidade (MVP mínimo)

- Logs estruturados por requestId.
- Erros 4xx/5xx com código estável (`TAG_DUPLICATE`, `INSPECTION_ALREADY_OPEN`, etc.).

## Decisões explícitas

| Decisão | Escolha |
| --- | --- |
| Banco | MongoDB |
| Tenancy | `organizationId` no documento |
| Leituras/findings | Embutidos em `inspections` no MVP |
| Auth | JWT |
| API única | Sim (web + futuro app) |
| Momento RFID | Check-out |
| Idioma | Preferência por usuário (`pt-BR` / `en` / `es`); UI traduzida no cliente |
| Tema | Preferência por usuário (`light` / `dark` / `system`); UI no cliente |

## Fora desta arquitetura (por enquanto)

- Filas/workers (só se o volume de diff exigir).
- Event sourcing completo.
- Banco analítico separado.

## Documentos relacionados

| Documento | Conteúdo |
| --- | --- |
| [`03-regras-de-negocio.md`](03-regras-de-negocio.md) | Regras de domínio |
| [`05-modelo-de-dados.md`](05-modelo-de-dados.md) | Coleções e índices |
| [`06-fluxos.md`](06-fluxos.md) | Fluxos de uso e API |
| [`08-padroes-de-engenharia.md`](08-padroes-de-engenharia.md) | Camadas no código, Git, commits, testes |


