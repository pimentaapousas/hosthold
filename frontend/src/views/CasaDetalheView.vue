<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import FormularioItem from '../components/FormularioItem.vue'
import EstadoVazio from '../components/EstadoVazio.vue'
import EtiquetaEstado from '../components/EtiquetaEstado.vue'
import { useInventario, formatarMoeda } from '../stores/inventario'

const rota = useRoute()
const { casaPorId, responsavelPorId, itensDaCasa, removerItem } = useInventario()

const modalAberto = ref(false)
const itemEmEdicao = ref(null)
const busca = ref('')

const casa = computed(() => casaPorId(rota.params.id))
const responsavel = computed(() =>
  casa.value?.responsavelId ? responsavelPorId(casa.value.responsavelId) : null,
)

const itens = computed(() => (casa.value ? itensDaCasa(casa.value.id) : []))

const itensFiltrados = computed(() => {
  const termo = busca.value.trim().toLowerCase()
  const lista = termo
    ? itens.value.filter((i) => [i.nome, i.tagRfid, i.categoria].join(' ').toLowerCase().includes(termo))
    : itens.value
  return [...lista].sort(
    (a, b) => a.ambiente.localeCompare(b.ambiente, 'pt-BR') || a.nome.localeCompare(b.nome, 'pt-BR'),
  )
})

const resumo = computed(() => {
  const lista = itens.value
  const comTag = lista.filter((i) => (i.tagRfid ?? '').trim()).length
  return {
    unidades: lista.reduce((total, i) => total + (Number(i.quantidade) || 0), 0),
    valor: lista.reduce(
      (total, i) => total + (Number(i.valorUnitario) || 0) * (Number(i.quantidade) || 0),
      0,
    ),
    comTag,
    cobertura: lista.length ? Math.round((comTag / lista.length) * 100) : 0,
    atencao: lista.filter((i) => ['Danificado', 'Faltando'].includes(i.estado)).length,
  }
})

const porAmbiente = computed(() => {
  const mapa = new Map()
  itens.value.forEach((item) => {
    const atual = mapa.get(item.ambiente) ?? { registros: 0, unidades: 0 }
    atual.registros += 1
    atual.unidades += Number(item.quantidade) || 0
    mapa.set(item.ambiente, atual)
  })
  return [...mapa.entries()].sort((a, b) => b[1].unidades - a[1].unidades)
})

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
  <div v-if="!casa">
    <RouterLink to="/casas" class="voltar">← Voltar para casas</RouterLink>
    <div class="cartao">
      <EstadoVazio icone="⌂" titulo="Casa não encontrada" descricao="Ela pode ter sido removida." />
    </div>
  </div>

  <div v-else class="pilha">
    <div>
      <RouterLink to="/casas" class="voltar">← Voltar para casas</RouterLink>
      <header class="pagina-topo" style="margin-bottom: 0">
        <div>
          <h1 class="pagina-titulo">
            {{ casa.nome }}
            <span v-if="casa.codigo" class="codigo" style="font-size: 13px">{{ casa.codigo }}</span>
          </h1>
          <p class="pagina-descricao">
            {{ casa.endereco }}
            <template v-if="casa.cidade"> · {{ casa.cidade }}</template>
            <template v-if="casa.uf">/{{ casa.uf }}</template>
          </p>
        </div>
        <button class="botao botao-primario" @click="abrirNovo">+ Novo item</button>
      </header>
    </div>

    <div class="grade-indicadores" style="margin-bottom: 0">
      <div class="indicador">
        <div class="indicador-rotulo">Itens no inventário</div>
        <div class="indicador-valor">{{ resumo.unidades }}</div>
        <div class="indicador-nota">{{ itens.length }} registros distintos</div>
      </div>
      <div class="indicador">
        <div class="indicador-rotulo">Patrimônio estimado</div>
        <div class="indicador-valor">{{ formatarMoeda(resumo.valor) }}</div>
        <div class="indicador-nota">Soma de valor unitário × quantidade</div>
      </div>
      <div class="indicador">
        <div class="indicador-rotulo">Cobertura RFID</div>
        <div class="indicador-valor">{{ resumo.cobertura }}%</div>
        <div class="barra-progresso"><span :style="{ width: `${resumo.cobertura}%` }" /></div>
      </div>
      <div class="indicador">
        <div class="indicador-rotulo">Precisam de atenção</div>
        <div class="indicador-valor">{{ resumo.atencao }}</div>
        <div class="indicador-nota">Danificados ou faltando</div>
      </div>
    </div>

    <div class="cartao">
      <div class="cartao-titulo">Dados da casa</div>
      <div class="cartao-corpo">
        <div class="lista-definicao">
          <div>
            <div class="definicao-rotulo">Responsável pela verificação</div>
            <div class="definicao-valor">
              <template v-if="responsavel">
                {{ responsavel.nome }}
                <div class="celula-secundaria">
                  {{ responsavel.funcao }}
                  <template v-if="responsavel.telefone"> · {{ responsavel.telefone }}</template>
                </div>
              </template>
              <span v-else class="celula-secundaria">Não atribuído</span>
            </div>
          </div>
          <div>
            <div class="definicao-rotulo">Quartos</div>
            <div class="definicao-valor">{{ casa.quartos || '—' }}</div>
          </div>
          <div>
            <div class="definicao-rotulo">Situação</div>
            <div class="definicao-valor">
              <span class="etiqueta" :class="casa.ativa ? 'etiqueta-sucesso' : 'etiqueta-neutra'">
                {{ casa.ativa ? 'Ativa' : 'Inativa' }}
              </span>
            </div>
          </div>
          <div v-if="porAmbiente.length">
            <div class="definicao-rotulo">Ambientes com itens</div>
            <div class="definicao-valor">
              <span
                v-for="[ambiente, dados] in porAmbiente"
                :key="ambiente"
                class="etiqueta etiqueta-neutra"
                style="margin: 0 4px 4px 0"
              >
                {{ ambiente }}: {{ dados.unidades }}
              </span>
            </div>
          </div>
        </div>
        <div v-if="casa.observacoes" style="margin-top: 16px">
          <div class="definicao-rotulo">Observações</div>
          <div class="definicao-valor">{{ casa.observacoes }}</div>
        </div>
      </div>
    </div>

    <div class="cartao">
      <div class="cartao-titulo">
        <span>Inventário</span>
        <input
          v-model="busca"
          class="entrada"
          style="width: 240px"
          placeholder="Buscar item nesta casa…"
        />
      </div>

      <EstadoVazio
        v-if="!itens.length"
        icone="▦"
        titulo="Inventário vazio"
        descricao="Cadastre os bens que estão nesta casa."
      >
        <button class="botao botao-primario" @click="abrirNovo">Cadastrar item</button>
      </EstadoVazio>

      <EstadoVazio v-else-if="!itensFiltrados.length" icone="⌕" titulo="Nenhum item encontrado" />

      <div v-else class="tabela-rolagem">
        <table class="tabela">
          <thead>
            <tr>
              <th>Item</th>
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
                <div v-if="item.observacoes" class="celula-secundaria">{{ item.observacoes }}</div>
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
    </div>

    <FormularioItem
      v-if="modalAberto"
      :item="itemEmEdicao"
      :casa-fixa="casa.id"
      @fechar="modalAberto = false"
    />
  </div>
</template>
