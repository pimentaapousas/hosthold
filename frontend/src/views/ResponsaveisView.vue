<script setup>
import { ref, reactive, computed } from 'vue'
import AppModal from '../components/AppModal.vue'
import EstadoVazio from '../components/EstadoVazio.vue'
import { useInventario, FUNCOES } from '../stores/inventario'

const { casas, responsaveis, salvarResponsavel, removerResponsavel } = useInventario()

const busca = ref('')
const modalAberto = ref(false)
const emEdicao = ref(null)
const erros = ref({})

const formulario = reactive({
  id: null,
  nome: '',
  funcao: FUNCOES[0],
  telefone: '',
  email: '',
  ativo: true,
  observacoes: '',
})

const listaFiltrada = computed(() => {
  const termo = busca.value.trim().toLowerCase()
  const lista = termo
    ? responsaveis.value.filter((pessoa) =>
        [pessoa.nome, pessoa.email, pessoa.telefone, pessoa.funcao]
          .join(' ')
          .toLowerCase()
          .includes(termo),
      )
    : responsaveis.value
  return [...lista].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
})

function casasDoResponsavel(id) {
  return casas.value.filter((casa) => casa.responsavelId === id)
}

function abrirNovo() {
  Object.assign(formulario, {
    id: null,
    nome: '',
    funcao: FUNCOES[0],
    telefone: '',
    email: '',
    ativo: true,
    observacoes: '',
  })
  erros.value = {}
  emEdicao.value = null
  modalAberto.value = true
}

function abrirEdicao(pessoa) {
  Object.assign(formulario, pessoa)
  erros.value = {}
  emEdicao.value = pessoa
  modalAberto.value = true
}

function validar() {
  const novos = {}
  if (!formulario.nome.trim()) novos.nome = 'Informe o nome.'
  if (!formulario.telefone.trim() && !formulario.email.trim()) {
    novos.contato = 'Informe ao menos um contato (telefone ou e-mail).'
  }
  if (formulario.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formulario.email.trim())) {
    novos.email = 'E-mail inválido.'
  }
  erros.value = novos
  return Object.keys(novos).length === 0
}

function enviar() {
  if (!validar()) return
  salvarResponsavel({
    ...formulario,
    nome: formulario.nome.trim(),
    telefone: formulario.telefone.trim(),
    email: formulario.email.trim(),
  })
  modalAberto.value = false
}

function confirmarRemocao(pessoa) {
  const vinculadas = casasDoResponsavel(pessoa.id).length
  const aviso = vinculadas
    ? `Remover "${pessoa.nome}"? ${vinculadas} casa(s) ficarão sem responsável.`
    : `Remover "${pessoa.nome}"?`
  if (confirm(aviso)) removerResponsavel(pessoa.id)
}
</script>

<template>
  <div>
    <header class="pagina-topo">
      <div>
        <h1 class="pagina-titulo">Responsáveis</h1>
        <p class="pagina-descricao">
          Pessoas que fazem a verificação do inventário nas casas.
        </p>
      </div>
      <button class="botao botao-primario" @click="abrirNovo">+ Novo responsável</button>
    </header>

    <div v-if="responsaveis.length" class="filtros">
      <input v-model="busca" class="entrada busca" placeholder="Buscar por nome, função ou contato…" />
      <span class="celula-secundaria">{{ listaFiltrada.length }} de {{ responsaveis.length }}</span>
    </div>

    <div class="cartao">
      <EstadoVazio
        v-if="!responsaveis.length"
        icone="☺"
        titulo="Nenhum responsável cadastrado"
        descricao="Cadastre quem vai conferir o inventário para poder vincular às casas."
      >
        <button class="botao botao-primario" @click="abrirNovo">Cadastrar responsável</button>
      </EstadoVazio>

      <EstadoVazio
        v-else-if="!listaFiltrada.length"
        icone="⌕"
        titulo="Nada encontrado"
        descricao="Ajuste a busca para ver outros responsáveis."
      />

      <div v-else class="tabela-rolagem">
        <table class="tabela">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Função</th>
              <th>Contato</th>
              <th>Casas atribuídas</th>
              <th>Situação</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="pessoa in listaFiltrada" :key="pessoa.id">
              <td>
                <div class="celula-principal">{{ pessoa.nome }}</div>
                <div v-if="pessoa.observacoes" class="celula-secundaria">
                  {{ pessoa.observacoes }}
                </div>
              </td>
              <td><span class="etiqueta etiqueta-info">{{ pessoa.funcao }}</span></td>
              <td>
                <div v-if="pessoa.telefone">{{ pessoa.telefone }}</div>
                <div v-if="pessoa.email" class="celula-secundaria">{{ pessoa.email }}</div>
              </td>
              <td>
                <template v-if="casasDoResponsavel(pessoa.id).length">
                  <RouterLink
                    v-for="casa in casasDoResponsavel(pessoa.id)"
                    :key="casa.id"
                    :to="`/casas/${casa.id}`"
                    class="etiqueta etiqueta-neutra"
                    style="margin-right: 4px"
                  >
                    {{ casa.nome }}
                  </RouterLink>
                </template>
                <span v-else class="celula-secundaria">Nenhuma</span>
              </td>
              <td>
                <span class="etiqueta" :class="pessoa.ativo ? 'etiqueta-sucesso' : 'etiqueta-neutra'">
                  {{ pessoa.ativo ? 'Ativo' : 'Inativo' }}
                </span>
              </td>
              <td>
                <div class="acoes-linha">
                  <button class="botao botao-pequeno" @click="abrirEdicao(pessoa)">Editar</button>
                  <button class="botao botao-pequeno botao-perigo" @click="confirmarRemocao(pessoa)">
                    Excluir
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <AppModal
      v-if="modalAberto"
      :titulo="emEdicao ? 'Editar responsável' : 'Novo responsável'"
      @fechar="modalAberto = false"
    >
      <form class="grade-formulario" @submit.prevent="enviar">
        <div class="campo">
          <label class="rotulo" for="resp-nome">Nome completo</label>
          <input
            id="resp-nome"
            v-model="formulario.nome"
            class="entrada"
            :class="{ invalida: erros.nome }"
            placeholder="Ex.: Ana Souza"
          />
          <span v-if="erros.nome" class="erro-campo">{{ erros.nome }}</span>
        </div>

        <div class="campo">
          <label class="rotulo" for="resp-funcao">Função</label>
          <select id="resp-funcao" v-model="formulario.funcao" class="selecao">
            <option v-for="funcao in FUNCOES" :key="funcao" :value="funcao">{{ funcao }}</option>
          </select>
        </div>

        <div class="campo">
          <label class="rotulo" for="resp-telefone">Telefone</label>
          <input
            id="resp-telefone"
            v-model="formulario.telefone"
            class="entrada"
            placeholder="(48) 99999-0000"
          />
        </div>

        <div class="campo">
          <label class="rotulo" for="resp-email">E-mail</label>
          <input
            id="resp-email"
            v-model="formulario.email"
            class="entrada"
            :class="{ invalida: erros.email }"
            type="email"
            placeholder="nome@exemplo.com"
          />
          <span v-if="erros.email" class="erro-campo">{{ erros.email }}</span>
        </div>

        <div v-if="erros.contato" class="campo campo-largo">
          <span class="erro-campo">{{ erros.contato }}</span>
        </div>

        <div class="campo campo-largo">
          <label class="rotulo" for="resp-obs">
            Observações <span class="rotulo-opcional">(opcional)</span>
          </label>
          <textarea id="resp-obs" v-model="formulario.observacoes" class="area-texto" />
        </div>

        <div class="campo campo-largo">
          <label class="caixa-selecao">
            <input v-model="formulario.ativo" type="checkbox" />
            Responsável ativo
          </label>
        </div>
      </form>

      <template #rodape>
        <button type="button" class="botao" @click="modalAberto = false">Cancelar</button>
        <button type="button" class="botao botao-primario" @click="enviar">
          {{ emEdicao ? 'Salvar alterações' : 'Cadastrar responsável' }}
        </button>
      </template>
    </AppModal>
  </div>
</template>
