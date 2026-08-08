<script setup>
import { reactive, computed, ref } from 'vue'
import AppModal from './AppModal.vue'
import {
  useInventario,
  CATEGORIAS,
  AMBIENTES,
  ESTADOS_ITEM,
  formatarMoeda,
} from '../stores/inventario'

const props = defineProps({
  item: { type: Object, default: null },
  casaFixa: { type: String, default: '' },
})

const emit = defineEmits(['fechar'])

const { casas, salvarItem, tagRfidEmUso } = useInventario()

const editando = computed(() => Boolean(props.item))

const formulario = reactive({
  id: props.item?.id ?? null,
  casaId: props.item?.casaId ?? props.casaFixa ?? '',
  nome: props.item?.nome ?? '',
  categoria: props.item?.categoria ?? CATEGORIAS[0],
  ambiente: props.item?.ambiente ?? AMBIENTES[0],
  quantidade: props.item?.quantidade ?? 1,
  estado: props.item?.estado ?? 'Bom',
  valorUnitario: props.item?.valorUnitario ?? '',
  tagRfid: props.item?.tagRfid ?? '',
  numeroSerie: props.item?.numeroSerie ?? '',
  observacoes: props.item?.observacoes ?? '',
})

const erros = ref({})

const valorTotal = computed(
  () => (Number(formulario.valorUnitario) || 0) * (Number(formulario.quantidade) || 0),
)

function validar() {
  const novos = {}
  if (!formulario.nome.trim()) novos.nome = 'Informe o nome do item.'
  if (!formulario.casaId) novos.casaId = 'Selecione a casa.'
  if (!formulario.quantidade || Number(formulario.quantidade) < 1) {
    novos.quantidade = 'A quantidade deve ser no mínimo 1.'
  }
  if (formulario.tagRfid.trim() && tagRfidEmUso(formulario.tagRfid, formulario.id)) {
    novos.tagRfid = 'Esta tag RFID já está vinculada a outro item.'
  }
  erros.value = novos
  return Object.keys(novos).length === 0
}

function enviar() {
  if (!validar()) return
  salvarItem({
    ...formulario,
    nome: formulario.nome.trim(),
    tagRfid: formulario.tagRfid.trim().toUpperCase(),
    numeroSerie: formulario.numeroSerie.trim(),
    quantidade: Number(formulario.quantidade),
    valorUnitario: Number(formulario.valorUnitario) || 0,
  })
  emit('fechar')
}

// Placeholder do leitor: gera uma tag até o equipamento estar disponível.
function gerarTag() {
  let tentativa
  do {
    tentativa = `RFID-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
  } while (tagRfidEmUso(tentativa, formulario.id))
  formulario.tagRfid = tentativa
  delete erros.value.tagRfid
}
</script>

<template>
  <AppModal :titulo="editando ? 'Editar item' : 'Novo item'" @fechar="emit('fechar')">
    <form class="grade-formulario" @submit.prevent="enviar">
      <div class="campo campo-largo">
        <label class="rotulo" for="item-nome">Nome do item</label>
        <input
          id="item-nome"
          v-model="formulario.nome"
          class="entrada"
          :class="{ invalida: erros.nome }"
          placeholder="Ex.: Smart TV 50 polegadas"
        />
        <span v-if="erros.nome" class="erro-campo">{{ erros.nome }}</span>
      </div>

      <div class="campo">
        <label class="rotulo" for="item-casa">Casa</label>
        <select
          id="item-casa"
          v-model="formulario.casaId"
          class="selecao"
          :class="{ invalida: erros.casaId }"
          :disabled="Boolean(casaFixa)"
        >
          <option value="">Selecione…</option>
          <option v-for="casa in casas" :key="casa.id" :value="casa.id">
            {{ casa.nome }}
          </option>
        </select>
        <span v-if="erros.casaId" class="erro-campo">{{ erros.casaId }}</span>
      </div>

      <div class="campo">
        <label class="rotulo" for="item-ambiente">Ambiente</label>
        <select id="item-ambiente" v-model="formulario.ambiente" class="selecao">
          <option v-for="ambiente in AMBIENTES" :key="ambiente" :value="ambiente">
            {{ ambiente }}
          </option>
        </select>
      </div>

      <div class="campo">
        <label class="rotulo" for="item-categoria">Categoria</label>
        <select id="item-categoria" v-model="formulario.categoria" class="selecao">
          <option v-for="categoria in CATEGORIAS" :key="categoria" :value="categoria">
            {{ categoria }}
          </option>
        </select>
      </div>

      <div class="campo">
        <label class="rotulo" for="item-estado">Estado de conservação</label>
        <select id="item-estado" v-model="formulario.estado" class="selecao">
          <option v-for="estado in ESTADOS_ITEM" :key="estado" :value="estado">
            {{ estado }}
          </option>
        </select>
      </div>

      <div class="campo">
        <label class="rotulo" for="item-quantidade">Quantidade</label>
        <input
          id="item-quantidade"
          v-model="formulario.quantidade"
          class="entrada"
          :class="{ invalida: erros.quantidade }"
          type="number"
          min="1"
        />
        <span v-if="erros.quantidade" class="erro-campo">{{ erros.quantidade }}</span>
      </div>

      <div class="campo">
        <label class="rotulo" for="item-valor">
          Valor unitário <span class="rotulo-opcional">(R$)</span>
        </label>
        <input
          id="item-valor"
          v-model="formulario.valorUnitario"
          class="entrada"
          type="number"
          min="0"
          step="0.01"
          placeholder="0,00"
        />
        <span v-if="valorTotal > 0" class="dica-campo">
          Total do registro: {{ formatarMoeda(valorTotal) }}
        </span>
      </div>

      <div class="campo">
        <label class="rotulo" for="item-tag">
          Tag RFID <span class="rotulo-opcional">(opcional)</span>
        </label>
        <div style="display: flex; gap: 6px">
          <input
            id="item-tag"
            v-model="formulario.tagRfid"
            class="entrada"
            :class="{ invalida: erros.tagRfid }"
            placeholder="RFID-0001"
          />
          <button type="button" class="botao botao-pequeno" @click="gerarTag">Gerar</button>
        </div>
        <span v-if="erros.tagRfid" class="erro-campo">{{ erros.tagRfid }}</span>
        <span v-else class="dica-campo">Preencha quando a etiqueta for colada no item.</span>
      </div>

      <div class="campo">
        <label class="rotulo" for="item-serie">
          Número de série <span class="rotulo-opcional">(opcional)</span>
        </label>
        <input id="item-serie" v-model="formulario.numeroSerie" class="entrada" />
      </div>

      <div class="campo campo-largo">
        <label class="rotulo" for="item-obs">
          Observações <span class="rotulo-opcional">(opcional)</span>
        </label>
        <textarea
          id="item-obs"
          v-model="formulario.observacoes"
          class="area-texto"
          placeholder="Marcas de uso, garantia, local exato…"
        />
      </div>
    </form>

    <template #rodape>
      <button type="button" class="botao" @click="emit('fechar')">Cancelar</button>
      <button type="button" class="botao botao-primario" @click="enviar">
        {{ editando ? 'Salvar alterações' : 'Cadastrar item' }}
      </button>
    </template>
  </AppModal>
</template>
