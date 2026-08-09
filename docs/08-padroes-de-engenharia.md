# 08 — Padrões de engenharia

Documento de como construímos o HostHold: arquitetura de código, Git, commits e testes. Complementa a visão de sistema em [`04-arquitetura.md`](04-arquitetura.md) e o backlog em [`07-roadmap.md`](07-roadmap.md).

## Princípios

1. **Backend é a fonte da verdade** — regras de inventário, tenancy e vistoria vivem na API, não no Vue.
2. **Simplicidade no MVP** — camadas claras (controller → service → repository), sem Clean Architecture cerimonial.
3. **Uma demanda = uma branch = um PR** — rastreável pela issue do Project.
4. **Isolamento multi-tenant é inegociável** — todo acesso a dados filtra por `organizationId` do JWT.
5. **Testes de backend sobem junto com a feature** — não “depois do piloto”.

## Layout do repositório

Monorepo simples: front e back em pastas separadas, cada uma com seu `package.json`.

```
hosthold/
  docs/                 # produto e padrões
  frontend/             # Vue 3 + Vite
    src/
    package.json
  api/                  # Node + Mongo
    src/
      modules/          # por domínio: auth, houses, items, inspections, reports…
      shared/           # middleware, errors, config
      server.js
    tests/
    package.json
  README.md
```

- Rodar cada app a partir da sua pasta (`cd frontend` / `cd api`).
- Não misturar lógica de negócio de vistoria em `frontend/src/stores/`.

## Arquitetura de software

### Abordagem

**Arquitetura em camadas + módulos por domínio** (orientação limpa, sem pasta obrigatória de use-case por caso).

| Camada | Responsabilidade | Não faz |
| --- | --- | --- |
| Controller / route | HTTP, status, parse de body/query, autenticação já no middleware | Regra de negócio, query solta no Mongo |
| Service | Regras, orquestração, RBAC de domínio, diff de vistoria | Detalhe de driver/Mongoose |
| Repository | Persistência filtrada por tenant | Decidir se fechamento de vistoria é válido |
| Shared middleware | JWT, tenant context, validação de entrada, errors | |

Dependências apontam **para dentro**: controllers e infrastructure dependem de services/regras; services **não** importam Express/Vue.

### Módulos da API (espelho do 04)

```
api/src/modules/
  auth/
  organizations/
  users/
  houses/
  items/
  inspections/
  reports/
```

Cada módulo exporta o que o restante do app precisa (router + services). Evitar `utils` genéricos que importam tudo de todo mundo.

### Front Vue

- **Views** → páginas / rotas.
- **Components** → UI reutilizável.
- **Stores** → estado de sessão e cache UI; chamam o client HTTP.
- **api/** (client) → URLs, headers JWT, tratamento de erro de rede.

UI do vistoriador: mobile-first. Código em `frontend/`. Produção **sem** `localStorage` como fonte de inventário.

### Multi-tenant e security (checklist de qualquer PR de backend)

- [ ] Nunca confiar em `organizationId` vindo do body para escopo.
- [ ] Toda query de negócio inclui o tenant do JWT.
- [ ] Roles `owner` / `inspector` respeitadas nas rotas.
- [ ] Erros estáveis (`TAG_DUPLICATE`, `INSPECTION_ALREADY_OPEN`, …).
- [ ] Sem secrets no código ou no commit.

## Git e branches

### Branch principal

- `main` — sempre deployável / referência estável.
- Proteção recomendada: PR obrigatório; preferir não commit direto em `main`.

### Nomenclatura de branches

Uma issue do Project → uma branch:

| Prefixo | Uso | Exemplo |
| --- | --- | --- |
| `feature/` | Nova capacidade | `feature/1-mongo-schemas` |
| `fix/` | Correção de bug | `fix/12-device-auth-expired` |
| `docs/` | Só documentação | `docs/08-padroes` |
| `chore/` | Tooling, CI, deps | `chore/eslint-api` |
| `test/` | Só cobertura / harness de testes | `test/inspections-diff` |

Número da issue no nome facilita o vínculo com o board.

### Fluxo (GitHub Flow)

```mermaid
flowchart LR
  Issue[Issue_Project] --> Branch[Branch_feature_fix]
  Branch --> Commits[Commits_pequenos]
  Commits --> PR[Pull_Request]
  PR --> Review[Review_checklist]
  Review --> Main[main]
```

1. Pegar issue e **obrigatoriamente** mover o card no [Project host-hold](https://github.com/users/pimentaapousas/projects/2) para **In Progress**.
2. Criar branch a partir de `main` atualizado.
3. Implementar + testes de backend da feature.
4. Abrir PR descrevendo o *porquê* e como validar.
5. Merge → fechar issue e **obrigatoriamente** mover o card para **Done**.

Regra do board: iniciar tarefa → **In Progress**; finalizar tarefa → **Done**. Sem exceção no fluxo de agent/dev deste repositório.

### Escopo do PR

- Preferir PRs focados (uma issue ou fatia clara dela).
- Se a issue for grande, fatiar em sub-issues ou PRs sequenciais na mesma epic.

## Commits

### Conventional Commits

```
<tipo>(escopo opcional): #N descrição curta no imperativo

[corpo opcional — o *porquê*, não o diff linha a linha]
```

**Tipos comuns**

| Tipo | Quando |
| --- | --- |
| `feat` | Nova funcionalidade |
| `fix` | Correção |
| `docs` | Só docs |
| `test` | Só testes |
| `refactor` | Mudança sem alterar comportamento externo |
| `chore` | Build, CI, deps, configs |
| `perf` | Performance |

**Escopos úteis:** `auth`, `houses`, `items`, `inspections`, `reports`, `front`, `api`, `tenant`, `i18n`, `theme`.

**Exemplos**

```
feat(api): #1 schemas e índices Mongo
feat(auth): #2 login JWT e endpoint me
fix(inspections): #6 diff de tag extra no close
test(inspections): #6 casos faltante e extra
docs: #n atualiza regras de check-out
chore(api): adiciona script de teste no CI
```

Regras:

- Mensagem em português ou inglês — **escolher um e manter no repo** (padrão sugerido: **português** nas mensagens, como nos docs).
- Referenciar a issue com `#N` no subject quando fizer sentido.
- Um commit = uma mudança lógica (não misturar refactor grande + feature).

## Testes (backend)

Testes automatizados no **backend são obrigatórios** no MVP (Fase 1). O front pode ter testes depois; o risco multi-tenant e a regras de vistoria estão na API.

### Stack sugerida (definir na implementação da API)

| Item | Sugestão |
| --- | --- |
| Runner | Vitest ou Jest |
| HTTP | Supertest (contra o app Express/Nest) |
| Banco | Mongo em memória (`mongodb-memory-server`) ou container de teste |
| Asserts | nativos do runner + matchers claros |

Ajuste fino na issue de setup da API / Mongo; o que importa são os **níveis e regras** abaixo.

### O que testar

| Prioridade | Tipo | Exemplos |
| --- | --- | --- |
| Alta | Unitário em **services** | Diff esperado × lido; fechamento de vistoria; duplicidade de tag |
| Alta | Integração / API | Login; CRUD house/item com tenant; open → readings → close |
| Crítica | Isolamento multi-tenant | User org A **não** lê/escreve dados org B |
| Alta | RBAC | Inspector não acessa painel owner (e vice-versa, se aplicável) |
| Média | Repositório / índices | Só se a query for complexa ou risco de regressão alto |

Não precisar de cobertura de 100%. Preferir **casos de regra de negócio e segurança** descritos em [`03-regras-de-negocio.md`](03-regras-de-negocio.md).

### Organização

```
api/tests/
  unit/
    inspections/
      close-diff.test.js
  integration/
    auth.login.test.js
    tenant.isolation.test.js
    inspections.flow.test.js
```

Ou colocalizado: `modules/inspections/*.test.js` — desde que o CI rode tudo.

### Regras de ouro

1. **Toda feature de regra de negócio na API** traz testes no mesmo PR (ou explica no PR por que não e abre issue de test com link).
2. Bugs de produção → teste de regressão ao corrigir.
3. Testes **não** dependem de rede externa nem de Mongo de desenvolvimento compartilhado.
4. Cada teste cria seu próprio tenant/dados (ou fixture isolada) e limpa/isolar entre casos.
5. Preferir testar comportamento observável (status + body / efeito no banco), não implementação interna privada.

### Mínimo aceitável por área (Fase 1)

| Módulo | Testes mínimos sugeridos |
| --- | --- |
| Auth | login ok / credencial inválida / JWT de `me` |
| Tenant | duas orgs; listas e GET por id cruzado retornam 404/403 |
| Houses / items | CRUD no tenant; tag duplicada rejeitada se for regra |
| Inspections | open; readings; close com faltante e com extra; não abrir segunda se regra proibir |
| RBAC | rota owner bloqueada para inspector (e o contrário, se existir) |

### Front

- Não bloqueia merge no MVP.
- Quando houver, priorizar fluxos críticos (login, abrir/fechar vistoria) e deixar UI visual secundária.

## Definition of Done (issue / PR)

Uma demanda só vai para **Done** quando:

- [ ] Código na branch revisado (ou auto-revisão consciente se solo).
- [ ] Backend: testes novos/atualizados passando localmente (e CI, quando existir).
- [ ] Tenant e RBAC considerados explicitamente.
- [ ] Docs de regra atualizados se o comportamento do produto mudou (`03`, consolidado, etc.).
- [ ] Sem secrets, `.env` ou tokens no Git.
- [ ] PR mergeado em `main`; issue fechada / card em **Done**.

## CI (quando existir)

Objetivo mínimo:

1. Install deps da API.
2. Rodar lint (se configurado).
3. Rodar **suite de testes do backend**.
4. Falha no CI → não mergear em `main`.

## O que não fazemos (por enquanto)

- Git Flow com `develop` / `release` / `hotfix` fixos (reavaliar se o time e deploys crescerem).
- Clean Architecture com 5 camadas por feature.
- Feature flags complexas sem necessidade.
- Testes E2E end-to-end pesados no início (API bem coberta primeiro).
- Commits genericos (`fix`, `wip`, `ajuste`) sem contexto.

## Referências internas

- Arquitetura de sistema: [`04-arquitetura.md`](04-arquitetura.md)
- Regras de negócio: [`03-regras-de-negocio.md`](03-regras-de-negocio.md)
- Modelo de dados: [`05-modelo-de-dados.md`](05-modelo-de-dados.md)
- Roadmap e ordem Fase 1: [`07-roadmap.md`](07-roadmap.md)
- Board: [Project host-hold](https://github.com/users/pimentaapousas/projects/2)
