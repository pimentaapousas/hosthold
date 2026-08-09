# 03 — Regras de negócio

## 1. Organização e isolamento

1. Toda entidade de negócio carrega `organizationId`.
2. Operações só leem/escrevem dados da organização do usuário autenticado.
3. No MVP, um usuário não muda de organização após o cadastro.

## 2. Casas

1. Casa pertence a uma única organização.
2. Código interno da casa (`codigo`), se informado, é único **dentro da organização** (case-insensitive).
3. Casa pode estar `ativa` ou `inativa`. Casa inativa:
   - permanece no histórico;
   - não aparece como padrão para novas vistorias (owner ainda pode abrir se necessário).
4. Remover casa exige confirmação; itens da casa são removidos ou bloqueados — **MVP: exclusão em cascata dos itens** (igual ao protótipo atual).
5. Responsável pela verificação (`responsavelId` / inspetores) é opcional no cadastro, mas recomendado antes de operar check-outs.

## 3. Usuários e responsáveis

1. `users` autenticáveis têm `role`: `owner` | `inspector`.
2. Contato mínimo: e-mail válido **ou** telefone (para fichas de responsável); usuário autenticável exige e-mail único na plataforma.
3. Desativar usuário não apaga vistorias já realizadas.
4. Se um inspetor for removido/desativado, `inspectorIds` nas casas devem ser limpos desse id.

## 4. Itens do inventário

1. Item pertence a **uma** casa e a uma organização.
2. Campos mínimos: nome, casa, categoria, ambiente, quantidade (≥ 1), estado de conservação.
3. Estados: `Novo` | `Bom` | `Regular` | `Danificado` | `Faltando`.
4. Valor unitário é opcional; patrimônio estimado = soma(valorUnitario × quantidade).
5. Quantidade > 1 **sem tag individual**: no MVP, a conferência RFID trata itens **com tag**; itens sem tag entram no inventário financeiro/manual, mas não no diff automático de tags.
6. Mover item entre casas é operação explícita (update de `houseId`), não ocorre automaticamente no check-out.

### 4.1 Tag RFID

1. `tagRfid` é opcional no cadastro.
2. Se preenchida, deve ser única dentro da organização: índice `{ organizationId, tagRfid }` único (tags vazias/null não entram no índice único — usar partial filter).
3. Normalização: trim + uppercase na gravação.
4. Tag não pode ser reatribuída a outro item enquanto estiver ativa no primeiro.
5. Item sem tag não participa do conjunto “esperado” da conferência automática RFID (pode ser marcado manualmente como verificado/danificado/faltando na vistoria — fase 2 se não couber no MVP; no MVP, divergência automática = só itens com tag).

## 5. Vistoria de check-out (núcleo do produto)

### 5.1 Pré-condições

1. Usuário autenticado com papel `owner` ou `inspector`.
2. Casa existe, pertence à org e, se `inspectorIds` preenchido, o inspetor está na lista.
3. Só pode haver **uma vistoria `em_andamento`** por casa.
4. Tipo no MVP: apenas `checkout`.

### 5.2 Ciclo de vida

| Status | Significado |
| --- | --- |
| `em_andamento` | Sessão aberta; aceita leituras |
| `concluida` | Fechada sem faltantes/extras de tags (danificados manuais podem existir e ainda assim `concluida` se política assim definir — ver 5.4) |
| `com_pendencias` | Fechada com faltantes e/ou tags extras |
| `cancelada` | Abortada; não gera resolução obrigatória |

### 5.3 Leituras RFID

1. Cada leitura registra: `tagRfid`, `readAt`, origem (`manual` | `device`).
2. Tags duplicadas na mesma sessão são **deduplicadas** (mantém primeira ou última — MVP: última sobrescreve timestamp).
3. Leitura **não altera** o cadastro do item diretamente; só alimenta a sessão.
4. Tag lida que não existe no inventário da org → finding `extra` ao fechar.
5. Tag de item de **outra casa** da mesma org → finding `extra` (ou `tag_outra_casa` se quisermos distinguir — MVP: `extra` com observação do houseId esperado).

### 5.4 Fechamento e diff

Conjunto **esperado**: itens da casa com `tagRfid` preenchida e estado ≠ exclusão lógica.

Conjunto **lido**: tags únicas da sessão.

| Situação | Finding |
| --- | --- |
| Tag esperada e lida | `ok` |
| Tag esperada e não lida | `faltando` |
| Tag lida e não esperada nesta casa | `extra` |
| Item marcado manualmente como danificado na sessão | `danificado` |

Ao fechar:

1. Persist findings no documento da vistoria.
2. Para cada `faltando`: atualizar item para estado `Faltando` (ou criar flag `pendingResolution` — MVP: estado `Faltando`).
3. Para cada `danificado`: estado `Danificado`.
4. Tags `ok` não alteram estado (permanece Novo/Bom/Regular).
5. Status final da vistoria:
   - se existir `faltando` ou `extra` → `com_pendencias`;
   - senão → `concluida` (danificados ainda aparecem no painel do dono).

### 5.5 Resolução de divergências (owner)

Pendências ficam visíveis até o owner resolver:

| Ação | Efeito |
| --- | --- |
| Marcar recuperado | Item volta para estado `Bom` (ou anterior) |
| Baixar do inventário | Soft-delete ou remove item |
| Repor / novo item | Cadastra item novo (e tag nova se houver) |
| Ignorar extra | Finding arquivado; não cria item automaticamente |

## 6. Relatórios e painel (owner)

1. Totais: casas, itens, valor estimado, cobertura RFID (% itens com tag), contagem em atenção (`Faltando` + `Danificado`).
2. Lista de vistorias recentes com status.
3. Patrimônio por casa.

## 7. Auditoria mínima (MVP)

1. Vistoria guarda `inspectorId`, `startedAt`, `finishedAt`.
2. Findings guardam snapshot do nome do item / tag no momento do fechamento (evita perder histórico se o item for apagado depois).

## 8. Idioma e internacionalização (i18n)

O produto é **internacional**: a interface deve permitir troca de idioma.

1. Idiomas suportados no MVP: **`pt-BR`** (padrão), **`en`**, **`es`**.
2. A preferência é **por usuário** (`users.locale`), não por organização — dono e vistoriador podem usar idiomas diferentes na mesma conta.
3. Antes do login (ou sem preferência salva): usar último idioma escolhido no dispositivo; se não houver, idioma do navegador se estiver em `pt-BR` | `en` | `es`; senão `pt-BR`.
4. Qualquer usuário autenticado pode alterar o próprio idioma (seletor acessível na UI — login e área logada).
5. Traduz-se a **interface** (menus, botões, labels de status, mensagens de erro mapeadas por código). **Não** se traduz automaticamente conteúdo digitado pelo usuário (nome de casa, item, notas).
6. Datas e números na UI seguem o locale escolhido. Moeda do patrimônio no MVP permanece **BRL** (internacionalização de moeda fica fora deste escopo).
7. Códigos estáveis da API (`TAG_DUPLICATE`, status internos, etc.) **não** mudam por idioma; a mensagem exibida ao usuário é traduzida no cliente.

## 9. Tema da interface (claro / escuro)

A interface deve permitir troca entre tema claro e escuro.

1. Temas suportados no MVP: **`light`**, **`dark`** e **`system`** (segue a preferência do SO/navegador). Padrão: **`system`**.
2. A preferência é **por usuário** (`users.theme`), não por organização — dono e vistoriador podem usar temas diferentes na mesma conta.
3. Antes do login (ou sem preferência salva): usar último tema escolhido no dispositivo; se não houver, `system`.
4. Qualquer usuário autenticado pode alterar o próprio tema (seletor acessível na UI — login e área logada).
5. O tema aplica-se à **chrome da UI** (fundos, tipografia, bordas, componentes). Conteúdo cadastrado (fotos, textos digitados) não é “recolorido” além do que a própria UI já estiliza.
6. Com `system`, a UI reage a mudanças de `prefers-color-scheme` enquanto a sessão estiver aberta.

## 10. O que não é regra neste MVP

- Sincronização automática com reservas Airbnb.
- Multa automática ao hóspede.
- Inventário compartilhado entre casas.
- Check-in / vistoria periódica (ver roadmap).
- Tradução automática de conteúdo cadastrado pelo usuário.
- Multi-moeda / cotação.
- Temas customizados por organização (cores de marca próprias).
