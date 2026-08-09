# 07 — Roadmap

## Fase 0 — Protótipo (feito)

- Vue 3 com cadastro de casas, responsáveis e itens.
- Persistência em `localStorage`.
- Campo de tag RFID no item (manual).
- Sem auth, sem multi-tenant, sem vistoria.

**Referência:** código em [`frontend/`](../frontend/). API em [`api/`](../api/) (Fase 1).

---

## Fase 1 — MVP produto (próxima implementação)

**Objetivo:** dono e vistoriador usam o sistema de verdade, com dados no Mongo e conferência de check-out (mesmo com leitura manual de tags).

| Entrega | Detalhe |
| --- | --- |
| Specs | Documentos em [`docs/`](./); padrões de código/Git/testes em [`08-padroes-de-engenharia.md`](08-padroes-de-engenharia.md) |
| API Node + Mongo | Auth JWT, org, users, houses, items, inspections |
| Multi-tenant | `organizationId` em tudo |
| Front Vue | Login; store via API; telas de vistoria mobile-first |
| Check-out | Diff tag esperado × lido; findings; painel de pendências |
| RBAC | `owner` e `inspector` |
| i18n | UI em `pt-BR` / `en` / `es`; seletor de idioma; preferência em `users.locale` |
| Tema | UI claro/escuro (`light` / `dark` / `system`); seletor; preferência em `users.theme` |

**Critério de pronto:** piloto com 1 organização, ≥ 2 casas, vistoria de check-out gerando faltante/extra visível para o owner.

---

## Fase 2 — RFID no campo

**Objetivo:** o vistoriador deixa de digitar tags.

| Entrega | Detalhe |
| --- | --- |
| Integração leitor | App/web recebe stream/lote de tags → `readings` |
| UX de progresso | % de tags esperadas já lidas durante a sessão |
| Device auth | Token de dispositivo ou sessão do inspetor |
| Tratamento offline básico | Fila local de leituras se a rede cair (opcional nesta fase) |

**Dependência:** hardware escolhido e protocolo (USB/BLE/HTTP do gateway).

---

## Fase 3 — App nativo (mobile)

**Objetivo:** experiência principal do vistoriador no celular.

| Entrega | Detalhe |
| --- | --- |
| App iOS/Android | Consome a mesma API |
| Push | Avisar owner de vistoria `com_pendencias` |
| Câmera | Fotos em findings (danificado/faltando) |
| UX offline | Continuar vistoria sem rede e sincronizar depois |

---

## Fase 4 — Operação avançada

| Entrega | Detalhe |
| --- | --- |
| Check-in | Baseline opcional no início da estadia |
| Vistoria periódica | Agenda semanal/mensal |
| Integração reservas | Airbnb/PMS dispara tarefa de check-out |
| Multi-org por usuário | Gestor em mais de uma conta |
| Itens sem tag no fluxo | Checklist manual na mesma vistoria |
| Planos / billing | Cobrança SaaS |

---

## Priorização sugerida

```mermaid
flowchart LR
  F0[Fase0_Prototipo] --> F1[Fase1_MVP_API_Mongo]
  F1 --> F2[Fase2_Leitor_RFID]
  F2 --> F3[Fase3_App_Nativo]
  F3 --> F4[Fase4_Operacao_Avancada]
```

1. Fechar Fase 1 antes de investir em app nativo.
2. RFID hardware em paralelo ao final da Fase 1 (cadastro de tags já existe).
3. App nativo depois que a API de vistoria estiver estável.

## Riscos e mitigações

| Risco | Mitigação |
| --- | --- |
| Leitor RFID atrasar | MVP com leitura manual / simulador |
| Itens sem tag dominarem o inventário | Relatório de cobertura; meta de etiquetagem |
| Vazamento entre tenants | Testes automatizados de isolamento + middleware obrigatório |
| Escopo crescer cedo demais | Manter check-in e PMS na Fase 4 |

## Ordem de implementação técnica (Fase 1)

1. Mongo + schemas/índices ([`05-modelo-de-dados.md`](05-modelo-de-dados.md)).
2. Auth + organizations + users (incluir `locale` e `theme` no user).
3. Houses + items (migrar conceitos do protótipo).
4. Inspections (open, readings, close + diff).
5. Reports/painel.
6. Adaptar Vue: login, API client, telas de vistoria.
7. i18n no front (`pt-BR` / `en` / `es`) + persistir preferência.
8. Tema no front (`light` / `dark` / `system`) + persistir preferência.
9. Remover dependência de `localStorage` em produção (exceto preferências de idioma/tema pré-login, se mantidas).
