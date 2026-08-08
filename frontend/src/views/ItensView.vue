<script setup>
import { ref, computed } from 'vue'
import FormularioItem from '../components/FormularioItem.vue'
import EstadoVazio from '../components/EstadoVazio.vue'
import EtiquetaEstado from '../components/EtiquetaEstado.vue'
import {
  useInventario,
  formatarMoeda,
  CATEGORIAS,
  AMBIENTES,
  ESTADOS_ITEM,
} from '../stores/inventario'

const { casas, itens, casaPorId, removerItem } = useInventario()

const busca = ref('')
const filtroCasa = ref('')
const filtroCategoria = ref('')
const filtroAmbiente = ref('')
const filtroEstado = ref('')
const filtroTag = ref('')

const modalAberto = ref(false)
const itemEmEdicao = ref(null)

const itensFiltrados = computed(() => {
  const termo = busca.value.trim().toLowerCase()
  return itens.value
    .filter((item) => {
      if (filtroCasa.value && item.casaId !== filtroCasa.value) return false
      if (filtroCategoria.value && item.categoria !== filtroCategoria.value) return false
      if (filtroAmbiente.value && item.ambiente !== filtroAmbiente.value) return false
      if (filtroEstado.value && item.estado !== filtroEstado.value) return false
      if (filtroTag.value === 'com' && !(item.tagRfid ?? '').trim()) return false
      if (filtroTag.value === 'sem' && (item.tagRfid ?? '').trim()) return false
      if (termo) {
        const alvo = [item.nome, item.tagRfid, item.numeroSerie, item.observacoes]
          .join(' ')
          .toLowerCase()
        if (!alvo.includes(termo)) return false
      }
      return true
    })
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
})

const totalFiltrado = computed(() =>
  itensFiltrados.value.reduce(
    (total, i) => total + (Number(i.valorUnitario) || 0) * (Number(i.quantidade) || 0),
    0,
  ),
)

const temFiltroAtivo = computed(() =>
  Boolean(
    busca.value ||
      filtroCasa.value ||
      filtroCategoria.value ||
      filtroAmbiente.value ||
      filtroEstado.value ||
      filtroTag.value,
  ),
)

function limparFiltros() {
  busca.value = ''
  filtroCasa.value = ''
  filtroCategoria.value = ''
  filtroAmbiente.value = ''
  filtroEstado.value = ''
  filtroTag.value = ''
}

function abrirNovo() {
  itemEmEdicao.value = null
  modalAberto.value = true
}

function abrirEdicao(item) {
  itemEmEdicao.value = item
  modalAberto.value = true
}

function confirmarRemocao(item) {
  if (confirm(`Remover "${item.nome}" do inventário?`)) removerItem(item.id)
}
</script>

<template>
  <div>
    <header class="pagina-topo">
      <div>
        <h1 class="pagina-titulo">Itens</h1>
        <p class="pagina-descricao">
          Todo o patrimônio cadastrado, com filtros por casa, ambiente e estado.
        </p>
      </div>
      <button class="botao botao-primario" :disabled="!casas.length" @click="abrirNovo">
        + Novo item
      </button>
    </header>

    <div v-if="!casas.length" class="aviso">
      <span>ℹ</span>
      <span>
        Cadastre pelo menos uma casa antes de registrar itens.
        <RouterLink to="/casas" style="text-decoration: underline">Ir para casas</RouterLink>.
      </span>
    </div>

    <div v-if="itens.length" class="filtros">
      <input v-model="busca" class="entrada busca" placeholder="Buscar por nome, tag RFID ou série…" />
      <select v-model="filtroCasa" class="selecao">
        <option value="">Todas as casas</option>
        <option v-for="casa in casas" :key="casa.id" :value="casa.id">{{ casa.nome }}</option>
      </select>
      <select v-model="filtroCategoria" class="selecao">
        <option value="">Todas as categorias</option>
        <option v-for="categoria in CATEGORIAS" :key="categoria" :value="categoria">
          {{ categoria }}
        </option>
      </select>
      <select v-model="filtroAmbiente" class="selecao">
        <option value="">Todos os ambientes</option>
        <option v-for="ambiente in AMBIENTES" :key="ambiente" :value="ambiente">
          {{ ambiente }}
        </option>
      </select>
      <select v-model="filtroEstado" class="selecao">
        <option value="">Todos os estados</option>
        <option v-for="estado in ESTADOS_ITEM" :key="estado" :value="estado">{{ estado }}</option>
      </select>
      <select v-model="filtroTag" class="selecao">
        <option value="">Tag RFID: todas</option>
        <option value="com">Com tag</option>
        <option value="sem">Sem tag</option>
      </select>
      <button v-if="temFiltroAtivo" class="botao botao-texto" @click="limparFiltros">
        Limpar filtros
      </button>
    </div>

    <div class="cartao">
      <EstadoVazio
        v-if="!itens.length"
        icone="▦"
        titulo="Nenhum item cadastrado"
        descricao="Registre os bens de cada casa para montar o inventário."
      >
        <button class="botao botao-primario" :disabled="!casas.length" @click="abrirNovo">
          Cadastrar primeiro item
        </button>
      </EstadoVazio>

      <EstadoVazio
        v-else-if="!itensFiltrados.length"
        icone="⌕"
        titulo="Nenhum item corresponde aos filtros"
      >
        <button class="botao" @click="limparFiltros">Limpar filtros</button>
      </EstadoVazio>

      <template v-else>
        <div class="cartao-titulo">
          <span>{{ itensFiltrados.length }} registro(s)</span>
          <span class="celula-secundaria">Total: {{ formatarMoeda(totalFiltrado) }}</span>
        </div>
        <div class="tabela-rolagem">
          <table class="tabela">
            <thead>
              <tr>
                <th>Item</th>
                <th>Casa</th>
                <th>Ambiente</th>
                <th>Categoria</th>
                <th class="celula-direita">Qtd.</th>
                <th class="celula-direita">Valor total</th>
                <th>Estado</th>
                <th>Tag RFID</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in itensFiltrados" :key="item.id">
                <td>
                  <div class="celula-principal">{{ item.nome }}</div>
                  <div v-if="item.numeroSerie" class="celula-secundaria">
                    Série: {{ item.numeroSerie }}
                  </div>
                </td>
                <td>
                  <RouterLink v-if="casaPorId(item.casaId)" :to="`/casas/${item.casaId}`">
                    {{ casaPorId(item.casaId).nome }}
                  </RouterLink>
                  <span v-else class="celula-secundaria">—</span>
                </td>
                <td>{{ item.ambiente }}</td>
                <td class="celula-secundaria">{{ item.categoria }}</td>
                <td class="celula-direita">{{ item.quantidade }}</td>
                <td class="celula-direita">
                  {{ formatarMoeda((item.valorUnitario || 0) * (item.quantidade || 0)) }}
                </td>
                <td><EtiquetaEstado :estado="item.estado" /></td>
                <td>
                  <span v-if="item.tagRfid" class="codigo">{{ item.tagRfid }}</span>
                  <span v-else class="celula-secundaria">sem tag</span>
                </td>
                <td>
                  <div class="acoes-linha">
                    <button class="botao botao-pequeno" @click="abrirEdicao(item)">Editar</button>
                    <button class="botao botao-pequeno botao-perigo" @click="confirmarRemocao(item)">
                      Excluir
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </div>

    <FormularioItem v-if="modalAberto" :item="itemEmEdicao" @fechar="modalAberto = false" />
  </div>
</template>
