<script setup>
import { ref, reactive, computed } from 'vue'
import AppModal from '../components/AppModal.vue'
import EstadoVazio from '../components/EstadoVazio.vue'
import { useInventario, formatarMoeda } from '../stores/inventario'

const { casas, responsaveis, itensDaCasa, salvarCasa, removerCasa, responsavelPorId } =
  useInventario()

const busca = ref('')
const modalAberto = ref(false)
const casaEmEdicao = ref(null)
const erros = ref({})

const formulario = reactive({
  id: null,
  nome: '',
  codigo: '',
  endereco: '',
  cidade: '',
  uf: '',
  quartos: 1,
  responsavelId: '',
  ativa: true,
  observacoes: '',
})

const casasFiltradas = computed(() => {
  const termo = busca.value.trim().toLowerCase()
  const lista = termo
    ? casas.value.filter((casa) =>
        [casa.nome, casa.codigo, casa.endereco, casa.cidade]
          .join(' ')
          .toLowerCase()
          .includes(termo),
      )
    : casas.value
  return [...lista].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
})

function estatisticas(casaId) {
  const itens = itensDaCasa(casaId)
  return {
    registros: itens.length,
    unidades: itens.reduce((total, i) => total + (Number(i.quantidade) || 0), 0),
    valor: itens.reduce(
      (total, i) => total + (Number(i.valorUnitario) || 0) * (Number(i.quantidade) || 0),
      0,
    ),
  }
}

function abrirNova() {
  Object.assign(formulario, {
    id: null,
    nome: '',
    codigo: '',
    endereco: '',
    cidade: '',
    uf: '',
    quartos: 1,
    responsavelId: '',
    ativa: true,
    observacoes: '',
  })
  erros.value = {}
  casaEmEdicao.value = null
  modalAberto.value = true
}

function abrirEdicao(casa) {
  Object.assign(formulario, casa)
  erros.value = {}
  casaEmEdicao.value = casa
  modalAberto.value = true
}

function validar() {
  const novos = {}
  if (!formulario.nome.trim()) novos.nome = 'Informe o nome da casa.'
  if (!formulario.endereco.trim()) novos.endereco = 'Informe o endereço.'
  const codigo = formulario.codigo.trim().toLowerCase()
  if (
    codigo &&
    casas.value.some((c) => c.id !== formulario.id && c.codigo?.trim().toLowerCase() === codigo)
  ) {
    novos.codigo = 'Já existe outra casa com este código.'
  }
  erros.value = novos
  return Object.keys(novos).length === 0
}

function enviar() {
  if (!validar()) return
  salvarCasa({
    ...formulario,
    nome: formulario.nome.trim(),
    codigo: formulario.codigo.trim().toUpperCase(),
    endereco: formulario.endereco.trim(),
    cidade: formulario.cidade.trim(),
    uf: formulario.uf.trim().toUpperCase(),
    quartos: Number(formulario.quartos) || 0,
  })
  modalAberto.value = false
}

function confirmarRemocao(casa) {
  const total = itensDaCasa(casa.id).length
  const aviso = total
    ? `Remover "${casa.nome}"? Os ${total} item(ns) cadastrados nela também serão excluídos.`
    : `Remover "${casa.nome}"?`
  if (confirm(aviso)) removerCasa(casa.id)
}
</script>

<template>
  <div>
    <header class="pagina-topo">
      <div>
        <h1 class="pagina-titulo">Casas</h1>
        <p class="pagina-descricao">
          Cadastre cada imóvel e acompanhe o inventário vinculado a ele.
        </p>
      </div>
      <button class="botao botao-primario" @click="abrirNova">+ Nova casa</button>
    </header>

    <div v-if="casas.length" class="filtros">
      <input v-model="busca" class="entrada busca" placeholder="Buscar por nome, código ou endereço…" />
      <span class="celula-secundaria">{{ casasFiltradas.length }} de {{ casas.length }}</span>
    </div>

    <div class="cartao">
      <EstadoVazio
        v-if="!casas.length"
        icone="⌂"
        titulo="Nenhuma casa cadastrada"
        descricao="Comece cadastrando o primeiro imóvel para depois vincular os itens."
      >
        <button class="botao botao-primario" @click="abrirNova">Cadastrar primeira casa</button>
      </EstadoVazio>

      <EstadoVazio
        v-else-if="!casasFiltradas.length"
        icone="⌕"
        titulo="Nada encontrado"
        descricao="Ajuste a busca para ver outras casas."
      />

      <div v-else class="tabela-rolagem">
        <table class="tabela">
          <thead>
            <tr>
              <th>Casa</th>
              <th>Localização</th>
              <th>Responsável</th>
              <th class="celula-direita">Itens</th>
              <th class="celula-direita">Patrimônio</th>
              <th>Situação</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="casa in casasFiltradas" :key="casa.id">
              <td>
                <RouterLink :to="`/casas/${casa.id}`" class="celula-principal">
                  {{ casa.nome }}
                </RouterLink>
                <div v-if="casa.codigo" class="celula-secundaria">
                  <span class="codigo">{{ casa.codigo }}</span>
                </div>
              </td>
              <td>
                {{ casa.endereco }}
                <div class="celula-secundaria">
                  {{ [casa.cidade, casa.uf].filter(Boolean).join(' · ') || '—' }}
                </div>
              </td>
              <td>
                <template v-if="casa.responsavelId && responsavelPorId(casa.responsavelId)">
                  {{ responsavelPorId(casa.responsavelId).nome }}
                  <div class="celula-secundaria">
                    {{ responsavelPorId(casa.responsavelId).funcao }}
                  </div>
                </template>
                <span v-else class="celula-secundaria">Não atribuído</span>
              </td>
              <td class="celula-direita">
                {{ estatisticas(casa.id).unidades }}
                <div class="celula-secundaria">{{ estatisticas(casa.id).registros }} registros</div>
              </td>
              <td class="celula-direita">{{ formatarMoeda(estatisticas(casa.id).valor) }}</td>
              <td>
                <span class="etiqueta" :class="casa.ativa ? 'etiqueta-sucesso' : 'etiqueta-neutra'">
                  {{ casa.ativa ? 'Ativa' : 'Inativa' }}
                </span>
              </td>
              <td>
                <div class="acoes-linha">
                  <RouterLink :to="`/casas/${casa.id}`" class="botao botao-pequeno">Abrir</RouterLink>
                  <button class="botao botao-pequeno" @click="abrirEdicao(casa)">Editar</button>
                  <button class="botao botao-pequeno botao-perigo" @click="confirmarRemocao(casa)">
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
      :titulo="casaEmEdicao ? 'Editar casa' : 'Nova casa'"
      @fechar="modalAberto = false"
    >
      <form class="grade-formulario" @submit.prevent="enviar">
        <div class="campo">
          <label class="rotulo" for="casa-nome">Nome da casa</label>
          <input
            id="casa-nome"
            v-model="formulario.nome"
            class="entrada"
            :class="{ invalida: erros.nome }"
            placeholder="Ex.: Casa Beira-Mar"
          />
          <span v-if="erros.nome" class="erro-campo">{{ erros.nome }}</span>
        </div>

        <div class="campo">
          <label class="rotulo" for="casa-codigo">
            Código interno <span class="rotulo-opcional">(opcional)</span>
          </label>
          <input
            id="casa-codigo"
            v-model="formulario.codigo"
            class="entrada"
            :class="{ invalida: erros.codigo }"
            placeholder="BM-01"
          />
          <span v-if="erros.codigo" class="erro-campo">{{ erros.codigo }}</span>
        </div>

        <div class="campo campo-largo">
          <label class="rotulo" for="casa-endereco">Endereço</label>
          <input
            id="casa-endereco"
            v-model="formulario.endereco"
            class="entrada"
            :class="{ invalida: erros.endereco }"
            placeholder="Rua, número e complemento"
          />
          <span v-if="erros.endereco" class="erro-campo">{{ erros.endereco }}</span>
        </div>

        <div class="campo">
          <label class="rotulo" for="casa-cidade">Cidade</label>
          <input id="casa-cidade" v-model="formulario.cidade" class="entrada" />
        </div>

        <div class="campo">
          <label class="rotulo" for="casa-uf">UF</label>
          <input id="casa-uf" v-model="formulario.uf" class="entrada" maxlength="2" placeholder="SC" />
        </div>

        <div class="campo">
          <label class="rotulo" for="casa-quartos">Quartos</label>
          <input id="casa-quartos" v-model="formulario.quartos" class="entrada" type="number" min="0" />
        </div>

        <div class="campo">
          <label class="rotulo" for="casa-responsavel">Responsável pela verificação</label>
          <select id="casa-responsavel" v-model="formulario.responsavelId" class="selecao">
            <option value="">Não atribuído</option>
            <option v-for="pessoa in responsaveis" :key="pessoa.id" :value="pessoa.id">
              {{ pessoa.nome }} — {{ pessoa.funcao }}
            </option>
          </select>
          <span v-if="!responsaveis.length" class="dica-campo">
            Cadastre responsáveis na aba correspondente.
          </span>
        </div>

        <div class="campo campo-largo">
          <label class="rotulo" for="casa-obs">
            Observações <span class="rotulo-opcional">(opcional)</span>
          </label>
          <textarea id="casa-obs" v-model="formulario.observacoes" class="area-texto" />
        </div>

        <div class="campo campo-largo">
          <label class="caixa-selecao">
            <input v-model="formulario.ativa" type="checkbox" />
            Casa ativa no aluguel
          </label>
        </div>
      </form>

      <template #rodape>
        <button type="button" class="botao" @click="modalAberto = false">Cancelar</button>
        <button type="button" class="botao botao-primario" @click="enviar">
          {{ casaEmEdicao ? 'Salvar alterações' : 'Cadastrar casa' }}
        </button>
      </template>
    </AppModal>
  </div>
</template>
