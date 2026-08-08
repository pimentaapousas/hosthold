# 06 — Fluxos principais

## 1. Onboarding da organização (owner)

```mermaid
flowchart TD
  Start[Criar_conta] --> Org[Cria_organization]
  Org --> OwnerUser[Cria_user_owner]
  OwnerUser --> Login[Login_JWT]
  Login --> Invite[Convidar_inspector]
  Invite --> Houses[Cadastrar_casas]
  Houses --> Items[Cadastrar_itens_e_tags]
  Items --> Ready[Pronto_para_vistorias]
```

1. Cadastro cria `organization` + primeiro `user` com `role: owner`.
2. Owner convida vistoriador(es).
3. Owner cadastra casas e inventário (com tags quando disponíveis).
4. Opcional: carregar dados de exemplo só em ambiente de demo (não produção).

## 2. Cadastro de inventário

```mermaid
flowchart TD
  House[Casa_existente] --> NewItem[Novo_item]
  NewItem --> Validate{tagRfid_preenchida?}
  Validate -->|sim| Unique{unica_na_org?}
  Unique -->|nao| Err[Erro_TAG_DUPLICATE]
  Unique -->|sim| Save[Salva_item]
  Validate -->|nao| Save
```

- Item sem tag: entra no patrimônio e listagens; **fora** do diff automático RFID.
- Item com tag: entra no conjunto esperado das vistorias daquela casa.

## 3. Vistoria de check-out (feliz)

```mermaid
sequenceDiagram
  participant I as Inspector
  participant UI as Web_Mobile
  participant API as API
  participant DB as MongoDB

  I->>UI: Abre casa apos checkout
  UI->>API: GET house + items resumo
  I->>UI: Iniciar vistoria
  UI->>API: POST /inspections type=checkout
  API->>DB: status em_andamento
  loop Leituras
    I->>UI: Le tag manual ou device
    UI->>API: POST readings
    API->>DB: upsert tag em readings
  end
  I->>UI: Finalizar
  UI->>API: POST /inspections/:id/close
  API->>DB: calcula findings
  API->>DB: atualiza items Faltando se preciso
  API->>UI: status + findings
  UI->>I: Mostra ok faltando extra
```

### Regras no fluxo

- Bloquear segunda vistoria `em_andamento` na mesma casa (`INSPECTION_ALREADY_OPEN`).
- Deduplicar tags na sessão.
- Ao fechar, status `concluida` ou `com_pendencias` conforme findings.

## 4. Vistoria com pendências → resolução do dono

```mermaid
flowchart TD
  Close[Vistoria_fechada] --> Pend{tem_faltando_ou_extra?}
  Pend -->|nao| Done[Status_concluida]
  Pend -->|sim| Flag[Status_com_pendencias]
  Flag --> Panel[Painel_owner_pendencias]
  Panel --> Resolve[Owner_resolve_finding]
  Resolve --> Recover[Recuperado]
  Resolve --> WriteOff[Baixar_item]
  Resolve --> IgnoreExtra[Ignorar_extra]
  Resolve --> Replace[Cadastrar_reposicao]
  Recover --> Clear[finding.resolved=true]
  WriteOff --> Clear
  IgnoreExtra --> Clear
  Replace --> Clear
```

## 5. Relatório / painel do dono

1. Owner abre Painel.
2. API agrega: totais de casas/itens/valor, cobertura RFID, itens em atenção, últimas vistorias.
3. Drill-down: casa → inventário → histórico de vistorias da casa.
4. Lista “precisa de atenção”: `condition` in `Faltando|Danificado` e/ou findings não resolvidos.

## 6. Cancelamento de vistoria

1. Inspector ou owner cancela sessão `em_andamento`.
2. Status → `cancelada`.
3. Nenhuma alteração de `condition` nos items.
4. Readings podem ser mantidos para auditoria ou descartados — **MVP: manter no documento**.

## 7. Erros de fluxo (códigos sugeridos)

| Código | Quando |
| --- | --- |
| `UNAUTHORIZED` | Sem token / token inválido |
| `FORBIDDEN` | Papel insuficiente ou casa fora de `inspectorIds` |
| `TAG_DUPLICATE` | Tag já usada na org |
| `INSPECTION_ALREADY_OPEN` | Já existe vistoria aberta na casa |
| `INSPECTION_NOT_OPEN` | Leitura/fecho em vistoria que não está `em_andamento` |
| `HOUSE_NOT_FOUND` | Casa inexistente ou de outra org |
| `ITEM_NOT_FOUND` | Item inválido |

## 8. Fluxos fora do MVP (referência)

- Check-in (baseline antes da estadia).
- Vistoria periódica agendada.
- Sync com calendário de reservas (abrir vistoria automaticamente no check-out).
- App nativo com SDK do leitor RFID.
