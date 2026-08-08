# HostHold

SaaS de inventário e conferência (RFID) para casas de temporada.

## Estrutura

```
hosthold/
  docs/        # produto, arquitetura e padrões
  frontend/    # Vue 3 + Vite (protótipo atual)
  api/         # Node + Mongo (Fase 1 — a implementar)
```

Specs e padrões: pasta [`docs/`](docs/), em especial [`docs/08-padroes-de-engenharia.md`](docs/08-padroes-de-engenharia.md).

## Frontend

```bash
cd frontend
npm install
npm run dev
```

- Dev: http://localhost:5173  
- Protótipo com casas, responsáveis e itens em `localStorage`.

## API

```bash
cd api
npm install   # quando houver dependências
npm run dev
```

Ainda sem endpoints; estrutura e `package.json` reservados para a Fase 1.

## Documentação

| Doc | Conteúdo |
| --- | --- |
| [01 — Visão](docs/01-visao-produto.md) | Produto e escopo |
| [04 — Arquitetura](docs/04-arquitetura.md) | Sistema e componentes |
| [08 — Padrões](docs/08-padroes-de-engenharia.md) | Pastas, Git, commits, testes |
| [07 — Roadmap](docs/07-roadmap.md) | Fases e ordem de implementação |
