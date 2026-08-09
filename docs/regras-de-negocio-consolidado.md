# HostHold — Regras de Negócio (documento consolidado)

**Versão:** 1.2  
**Público:** sócios e stakeholders de produto  
**Objetivo:** alinhar o que o sistema faz, quem usa, quais regras valem no MVP e o que fica para depois.

---

## 1. O que é o produto

**HostHold** é um sistema SaaS (multi-dono) para inventário e conferência de bens em casas de aluguel por temporada (Airbnb e similares).

### Problema que resolvemos

Entre uma estadia e outra, itens somem, quebram ou mudam de lugar sem registro confiável. A conferência manual é lenta e difícil de auditar.

### Como resolvemos

1. O dono cadastra o inventário esperado de cada casa (com etiquetas RFID quando houver).
2. No **check-out**, o vistoriador faz a conferência (no celular).
3. O sistema compara o que **deveria estar** com o que **foi encontrado**.
4. O dono recebe o relatório: ok, faltando, extra ou danificado.

### Proposta de valor em uma frase

Dar ao dono visibilidade do patrimônio e ao vistoriador um fluxo rápido de conferência pós-estadia, com rastreio por RFID.

---

## 2. Glossário rápido

| Termo | Significado |
| --- | --- |
| Organização | Conta da empresa/dono; isola os dados dos demais clientes |
| Casa | Imóvel com inventário próprio |
| Item | Bem do inventário (TV, jogo de cama, etc.) |
| Tag RFID | Identificador único da etiqueta colada no item |
| Vistoria | Sessão de conferência (no MVP: só check-out) |
| Divergência | Resultado da comparação (ok / faltando / extra / danificado) |
| Vistoriador | Quem executa a conferência no campo |

---

## 3. Quem usa o sistema

### 3.1 Dono / Gestor (Owner)

- Gerencia a conta e os usuários.
- Cadastra casas, itens e tags RFID.
- Acompanha painel, relatórios e pendências.
- Resolve o que faltou ou danificou (repor, baixar, marcar recuperado).
- Usa principalmente a **web no computador**.

### 3.2 Vistoriador (Inspector)

- Usuário **mais frequente** do dia a dia.
- Lista as casas, inicia a vistoria de check-out, registra leituras e fecha a conferência.
- Vê o resultado na hora (ok / faltando / extra).
- Usa principalmente o **celular** (web responsiva agora; app nativo depois).
- **Não** cria/exclui casas, **não** apaga inventário base, **não** convida usuários.

### 3.3 Matriz de permissões (MVP)

| Ação | Dono | Vistoriador |
| --- | --- | --- |
| Ver painel consolidado | Sim | Não (só resultado da vistoria) |
| Cadastrar/editar casas e itens | Sim | Não |
| Gerenciar usuários | Sim | Não |
| Ver inventário da casa | Sim | Sim (somente leitura) |
| Iniciar e fechar vistoria de check-out | Sim | Sim |
| Registrar leituras RFID | Sim | Sim |
| Resolver divergências no inventário | Sim | Não |
| Ver histórico de vistorias | Todas da conta | Só as próprias |
| Alterar o próprio idioma da interface | Sim | Sim |
| Alterar o próprio tema da interface | Sim | Sim |

### 3.4 Regras de acesso

- Cada usuário pertence a **uma única organização** no MVP.
- Dados de um dono **nunca** aparecem na conta de outro.
- Login por e-mail e senha.
- Uma casa pode restringir quais vistoriadores podem atuar nela; se não houver restrição, qualquer vistoriador da organização pode vistoriar.

---

## 4. Regras de negócio centrais

### 4.1 Organização e isolamento

- Tudo (casas, itens, vistorias) pertence a uma organização.
- Um usuário não troca de organização depois de cadastrado (no MVP).

### 4.2 Casas

- Cada casa pertence a uma única organização.
- Código interno da casa, se informado, é único dentro da organização.
- Casa pode estar **ativa** ou **inativa** (inativa fica no histórico e some do fluxo padrão de novas vistorias).
- Ao excluir uma casa, os itens dela também são excluídos (com confirmação).
- Responsável/vistoriador vinculado é opcional no cadastro, mas recomendado antes de operar check-outs.

### 4.3 Itens do inventário

- Cada item pertence a **uma** casa.
- Campos mínimos: nome, casa, categoria, ambiente, quantidade (≥ 1) e estado.
- Estados possíveis: **Novo**, **Bom**, **Regular**, **Danificado**, **Faltando**.
- Valor unitário é opcional; patrimônio estimado = soma (valor × quantidade).
- Mover um item entre casas é ação explícita — não acontece sozinho no check-out.

### 4.4 Tag RFID

- A tag é opcional no cadastro, mas essencial para a conferência automática.
- Se preenchida, é **única dentro da organização** (não pode haver duas etiquetas iguais na mesma conta).
- Item **sem tag** entra no inventário e no valor estimado, mas **não** entra no confronto automático de RFID no MVP.
- A leitura da tag durante a vistoria **não altera** o cadastro do item na hora; só alimenta a sessão. A alteração de estado ocorre no fechamento (quando aplicável).

### 4.5 Vistoria de check-out (núcleo do produto)

Momento definido: **após a saída do hóspede**.

**Antes de começar**

- Usuário autenticado (dono ou vistoriador).
- Casa da organização e, se houver lista de vistoriadores da casa, o usuário precisa estar nela.
- Só pode existir **uma vistoria em andamento** por casa.

**Durante**

- O vistoriador registra as tags encontradas (manual no MVP; leitor RFID na fase seguinte).
- Tags repetidas na mesma sessão são deduplicadas.
- É possível marcar item como danificado com observação.

**Ao fechar — comparação automática**

| Situação | Resultado |
| --- | --- |
| Tag esperada e encontrada | Ok |
| Tag esperada e não encontrada | Faltando |
| Tag encontrada e não esperada naquela casa | Extra |
| Item marcado manualmente como danificado | Danificado |

**Efeitos no inventário**

- Itens faltantes passam para estado **Faltando**.
- Itens danificados passam para estado **Danificado**.
- Itens ok mantêm o estado anterior.

**Status final da vistoria**

- **Concluída** — sem faltantes nem extras (danificados ainda aparecem no painel do dono).
- **Com pendências** — houve faltante e/ou tag extra.
- **Cancelada** — abortada; não altera inventário.

### 4.6 Resolução de pendências (dono)

As pendências ficam visíveis até o dono decidir:

| Ação do dono | Efeito |
| --- | --- |
| Marcar recuperado | Item volta para estado Bom (ou estado anterior) |
| Baixar do inventário | Remove o item do patrimônio |
| Repor | Cadastra item novo (e nova tag, se houver) |
| Ignorar extra | Arquiva a divergência; não cria item automaticamente |

### 4.7 Painel do dono

O dono vê, no mínimo:

- Quantidade de casas e itens.
- Patrimônio estimado (R$).
- Cobertura RFID (% de itens com etiqueta).
- Itens em atenção (faltando + danificados).
- Vistorias recentes e patrimônio por casa.

### 4.8 Auditoria mínima

- Toda vistoria registra quem fez, quando começou e quando terminou.
- As divergências guardam um “retrato” do nome do item/tag no momento do fechamento (o histórico não some se o item for apagado depois).

### 4.9 Idioma (negócio internacional)

O HostHold atende clientes em mais de um país; a UI precisa permitir **troca de idioma**.

- Idiomas no MVP: **português (pt-BR)**, **inglês (en)** e **espanhol (es)**. Padrão: `pt-BR`.
- Preferência **por usuário** (cada pessoa escolhe o seu idioma).
- Antes do login: lembrar a última escolha no dispositivo ou detectar o idioma do navegador (se suportado).
- Traduz menus, botões, status e mensagens da interface.
- **Não** traduz automaticamente o que o usuário digitou (nome da casa, do item, notas).
- Datas/números seguem o idioma escolhido; patrimônio no MVP continua em **R$** (multi-moeda depois).

### 4.10 Tema da interface (claro / escuro)

A UI precisa permitir **troca entre tema claro e escuro**.

- Temas no MVP: **claro (`light`)**, **escuro (`dark`)** e **sistema (`system`)**. Padrão: `system`.
- Preferência **por usuário** (cada pessoa escolhe o seu tema).
- Antes do login: lembrar a última escolha no dispositivo; se não houver, seguir o sistema.
- Com `system`, a tela acompanha a preferência do SO/navegador.
- Não há tema customizado por organização no MVP (cores de marca próprias ficam para depois).

---

## 5. Fluxo do dia a dia (resumo)

1. **Dono** cria a conta e convida vistoriadores.
2. **Dono** cadastra casas e inventário (com tags RFID quando possível).
3. Hóspede faz check-out.
4. **Vistoriador** abre a casa no celular, inicia a vistoria e lê as tags.
5. Sistema gera o resultado: ok / faltando / extra / danificado.
6. **Dono** vê as pendências no painel e resolve (repor, baixar, recuperar, ignorar).

---

## 6. O que entra no MVP

- Contas multi-dono (cada organização isolada).
- Papéis: dono e vistoriador.
- Cadastro de casas, usuários e itens (com tag RFID).
- Vistoria de **check-out** com confronto de tags e relatório de divergências.
- Painel do dono com patrimônio, cobertura RFID e itens em atenção.
- Web responsiva (vistoriador no celular pelo navegador).
- Backend com banco MongoDB (fonte oficial dos dados).
- **Troca de idioma na interface** (`pt-BR`, `en`, `es`).
- **Troca de tema na interface** (claro / escuro / seguir sistema).

## 7. O que fica de fora do MVP (próximas fases)

- App nativo (iOS/Android).
- Integração física do leitor RFID (no MVP a tag pode ser digitada/simulada).
- Vistoria de check-in ou periódica.
- Integração com calendário Airbnb / sistemas de reserva.
- Fotos anexadas às divergências.
- Usuário em várias organizações ao mesmo tempo.
- Multa automática ao hóspede.
- Cobrança/planos comerciais automatizados.
- Inventário compartilhado entre casas.
- Tradução automática de conteúdo cadastrado pelo usuário.
- Multi-moeda / cotação.
- Temas customizados por organização (cores de marca próprias).

---

## 8. Roadmap em alto nível

| Fase | Foco |
| --- | --- |
| **0 — Feita** | Protótipo web de cadastro (casas, responsáveis, itens) |
| **1 — MVP** | Conta multi-dono, login, inventário real, vistoria de check-out, painel |
| **2 — RFID no campo** | Leitor envia as tags automaticamente durante a vistoria |
| **3 — App nativo** | App mobile do vistoriador, fotos e uso offline |
| **4 — Operação avançada** | Check-in, vistorias periódicas, integração com reservas |

---

## 9. Critérios de sucesso do MVP

1. Dono cadastra casas e inventário com tags em um dia de piloto.
2. Vistoriador conclui um check-out e o dono vê faltantes/extras no mesmo dia.
3. Não existem tags RFID duplicadas dentro da mesma organização.
4. Dados de um dono nunca vazam para outro.

---

## 10. Decisões já fechadas

| Tema | Decisão |
| --- | --- |
| Modelo de negócio | SaaS multi-dono |
| Usuário principal no campo | Vistoriador (mobile-first) |
| Momento da conferência RFID | Check-out (pós-estadia) |
| Banco de dados | MongoDB |
| Inventário | Item sempre ligado a uma casa |
| Tag RFID | Única por organização |
| Conferência | Diff esperado × lido → ok / faltando / extra / danificado |
| Idioma | UI em `pt-BR` / `en` / `es`; preferência por usuário; conteúdo cadastrado não é traduzido |
| Tema | UI claro / escuro / sistema; preferência por usuário |

---

*Documento consolidado a partir das specs em `docs/01` a `docs/07`. Para detalhes técnicos (arquitetura, modelo de dados e fluxos de API), ver a pasta `docs/`. Padrões de engenharia (código, Git, commits e testes): [`08-padroes-de-engenharia.md`](08-padroes-de-engenharia.md).*
