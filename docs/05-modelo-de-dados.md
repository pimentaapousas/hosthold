# 05 — Modelo de dados (MongoDB)

## Diagrama de relacionamentos

```mermaid
erDiagram
  organizations ||--o{ users : has
  organizations ||--o{ houses : has
  organizations ||--o{ items : has
  organizations ||--o{ inspections : has
  houses ||--o{ items : contains
  houses ||--o{ inspections : receives
  users ||--o{ inspections : performs
  items }o--o| houses : houseId
```

Leituras (`readings`) e divergências (`findings`) ficam **embutidas** em `inspections` no MVP.

## Coleções

### `organizations`

```js
{
  _id: ObjectId,
  name: String,              // razão social / nome fantasia
  createdAt: Date,
  updatedAt: Date
}
```

Índices: nenhum crítico além de `_id`.

---

### `users`

```js
{
  _id: ObjectId,
  organizationId: ObjectId,
  name: String,
  email: String,             // único global
  passwordHash: String,
  role: "owner" | "inspector",
  phone: String,
  locale: "pt-BR" | "en" | "es", // preferência de idioma da UI; default "pt-BR"
  theme: "light" | "dark" | "system", // preferência de tema da UI; default "system"
  active: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

Índices:

- `{ email: 1 }` único
- `{ organizationId: 1, role: 1 }`

---

### `houses`

```js
{
  _id: ObjectId,
  organizationId: ObjectId,
  name: String,
  code: String,              // opcional, único por org
  address: String,
  city: String,
  state: String,             // UF
  bedrooms: Number,
  active: Boolean,
  responsibleUserId: ObjectId, // opcional
  inspectorIds: [ObjectId],    // vazio = qualquer inspector da org
  notes: String,
  createdAt: Date,
  updatedAt: Date
}
```

Índices:

- `{ organizationId: 1, name: 1 }`
- `{ organizationId: 1, code: 1 }` único com partial filter `code` string não vazia

---

### `items`

```js
{
  _id: ObjectId,
  organizationId: ObjectId,
  houseId: ObjectId,
  name: String,
  category: String,
  room: String,              // ambiente
  quantity: Number,          // >= 1
  condition: "Novo" | "Bom" | "Regular" | "Danificado" | "Faltando",
  unitValue: Number,         // opcional, default 0
  tagRfid: String,           // opcional, normalizado UPPER
  serialNumber: String,
  notes: String,
  createdAt: Date,
  updatedAt: Date
}
```

Índices:

- `{ organizationId: 1, houseId: 1 }`
- `{ organizationId: 1, tagRfid: 1 }` **único** com partial filter:
  ```js
  { partialFilterExpression: { tagRfid: { $type: "string", $gt: "" } } }
  ```
- `{ organizationId: 1, condition: 1 }` (painel de atenção)

---

### `inspections`

```js
{
  _id: ObjectId,
  organizationId: ObjectId,
  houseId: ObjectId,
  inspectorId: ObjectId,
  type: "checkout",          // MVP só este
  status: "em_andamento" | "concluida" | "com_pendencias" | "cancelada",
  startedAt: Date,
  finishedAt: Date,          // null enquanto aberta
  readings: [
    {
      tagRfid: String,
      readAt: Date,
      source: "manual" | "device"
    }
  ],
  findings: [
    {
      type: "ok" | "faltando" | "extra" | "danificado",
      tagRfid: String,
      itemId: ObjectId,      // null se extra desconhecido
      itemNameSnapshot: String,
      houseIdExpected: ObjectId, // preenchido se tag de outra casa
      notes: String,
      resolved: Boolean,     // default false; owner resolve depois
      resolvedAt: Date,
      resolution: String     // recuperado | baixado | ignorado | repor...
    }
  ],
  notes: String,
  createdAt: Date,
  updatedAt: Date
}
```

Índices:

- `{ organizationId: 1, houseId: 1, startedAt: -1 }`
- `{ organizationId: 1, inspectorId: 1, startedAt: -1 }`
- `{ organizationId: 1, status: 1 }`
- **Parcial único** para impedir duas abertas na mesma casa:
  ```js
  {
    key: { houseId: 1 },
    unique: true,
    partialFilterExpression: { status: "em_andamento" }
  }
  ```

## Relacionamentos e integridade

| Regra | Como garantir |
| --- | --- |
| Item ∈ casa da mesma org | Service valida `house.organizationId === item.organizationId` |
| Tag única na org | Índice único parcial |
| Uma vistoria aberta por casa | Índice único parcial em `em_andamento` |
| Findings com snapshot | Preencher `itemNameSnapshot` no close |

Mongo não faz FK automática: a API é responsável pela consistência.

## Agregações úteis (painel)

- Soma patrimônio: `items` group por `houseId` / org (`unitValue * quantity`).
- Cobertura RFID: count com tag / count total.
- Atenção: count `condition in [Faltando, Danificado]`.
- Pendências de vistoria: `findings` com `resolved: false` e type in `faltando|extra|danificado`.

## Evolução futura (não criar agora)

- Extrair `inspection_readings` / `inspection_findings` se documentos > 16MB ou queries pesadas em findings.
- Coleção `audit_logs`.
- Soft-delete (`deletedAt`) em items/houses.
