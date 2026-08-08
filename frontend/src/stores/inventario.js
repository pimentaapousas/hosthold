import { reactive, computed, watch } from 'vue'

const STORAGE_KEY = 'hosthold:v1'

export const CATEGORIAS = [
  'Eletrodoméstico',
  'Eletrônico',
  'Móvel',
  'Cama e banho',
  'Cozinha e utensílios',
  'Decoração',
  'Ferramenta',
  'Outro',
]

export const AMBIENTES = [
  'Sala',
  'Cozinha',
  'Quarto',
  'Banheiro',
  'Lavanderia',
  'Varanda',
  'Área externa',
  'Outro',
]

export const ESTADOS_ITEM = ['Novo', 'Bom', 'Regular', 'Danificado', 'Faltando']

export const FUNCOES = ['Vistoriador', 'Zelador', 'Limpeza', 'Gestor', 'Proprietário']

function novoId() {
  return crypto.randomUUID()
}

function estadoVazio() {
  return { casas: [], responsaveis: [], itens: [] }
}

function carregar() {
  try {
    const bruto = localStorage.getItem(STORAGE_KEY)
    if (!bruto) return null
    const dados = JSON.parse(bruto)
    return {
      casas: dados.casas ?? [],
      responsaveis: dados.responsaveis ?? [],
      itens: dados.itens ?? [],
    }
  } catch {
    return null
  }
}

const state = reactive(carregar() ?? estadoVazio())

watch(
  state,
  (valor) => localStorage.setItem(STORAGE_KEY, JSON.stringify(valor)),
  { deep: true },
)

export function useInventario() {
  const casas = computed(() => state.casas)
  const responsaveis = computed(() => state.responsaveis)
  const itens = computed(() => state.itens)

  function casaPorId(id) {
    return state.casas.find((c) => c.id === id) ?? null
  }

  function responsavelPorId(id) {
    return state.responsaveis.find((r) => r.id === id) ?? null
  }

  function itensDaCasa(casaId) {
    return state.itens.filter((i) => i.casaId === casaId)
  }

  function salvarCasa(dados) {
    if (dados.id) {
      const indice = state.casas.findIndex((c) => c.id === dados.id)
      if (indice !== -1) state.casas[indice] = { ...state.casas[indice], ...dados }
      return state.casas[indice]
    }
    const casa = { ...dados, id: novoId(), criadoEm: new Date().toISOString() }
    state.casas.push(casa)
    return casa
  }

  // Itens ficam órfãos sem a casa, então são removidos junto.
  function removerCasa(id) {
    state.casas = state.casas.filter((c) => c.id !== id)
    state.itens = state.itens.filter((i) => i.casaId !== id)
  }

  function salvarResponsavel(dados) {
    if (dados.id) {
      const indice = state.responsaveis.findIndex((r) => r.id === dados.id)
      if (indice !== -1) state.responsaveis[indice] = { ...state.responsaveis[indice], ...dados }
      return state.responsaveis[indice]
    }
    const responsavel = { ...dados, id: novoId(), criadoEm: new Date().toISOString() }
    state.responsaveis.push(responsavel)
    return responsavel
  }

  function removerResponsavel(id) {
    state.responsaveis = state.responsaveis.filter((r) => r.id !== id)
    state.casas.forEach((casa) => {
      if (casa.responsavelId === id) casa.responsavelId = ''
    })
  }

  function salvarItem(dados) {
    if (dados.id) {
      const indice = state.itens.findIndex((i) => i.id === dados.id)
      if (indice !== -1) state.itens[indice] = { ...state.itens[indice], ...dados }
      return state.itens[indice]
    }
    const item = { ...dados, id: novoId(), criadoEm: new Date().toISOString() }
    state.itens.push(item)
    return item
  }

  function removerItem(id) {
    state.itens = state.itens.filter((i) => i.id !== id)
  }

  function tagRfidEmUso(tag, ignorarItemId = null) {
    const normalizada = (tag ?? '').trim().toLowerCase()
    if (!normalizada) return false
    return state.itens.some(
      (i) => i.id !== ignorarItemId && (i.tagRfid ?? '').trim().toLowerCase() === normalizada,
    )
  }

  const resumo = computed(() => {
    const valorTotal = state.itens.reduce(
      (total, i) => total + (Number(i.valorUnitario) || 0) * (Number(i.quantidade) || 0),
      0,
    )
    const comTag = state.itens.filter((i) => (i.tagRfid ?? '').trim()).length
    return {
      totalCasas: state.casas.length,
      totalResponsaveis: state.responsaveis.length,
      totalItens: state.itens.reduce((total, i) => total + (Number(i.quantidade) || 0), 0),
      totalRegistros: state.itens.length,
      valorTotal,
      comTag,
      semTag: state.itens.length - comTag,
      atencao: state.itens.filter((i) => ['Danificado', 'Faltando'].includes(i.estado)).length,
    }
  })

  function limparTudo() {
    state.casas = []
    state.responsaveis = []
    state.itens = []
  }

  function carregarExemplo() {
    limparTudo()

    const ana = salvarResponsavel({
      nome: 'Ana Souza',
      funcao: 'Vistoriador',
      telefone: '(48) 99911-2233',
      email: 'ana.souza@exemplo.com',
      ativo: true,
      observacoes: 'Responsável pelas vistorias da região norte da ilha.',
    })
    const carlos = salvarResponsavel({
      nome: 'Carlos Lima',
      funcao: 'Zelador',
      telefone: '(48) 99822-4455',
      email: 'carlos.lima@exemplo.com',
      ativo: true,
      observacoes: '',
    })

    const beira = salvarCasa({
      nome: 'Casa Beira-Mar',
      codigo: 'BM-01',
      endereco: 'Av. das Rendeiras, 1200',
      cidade: 'Florianópolis',
      uf: 'SC',
      quartos: 3,
      responsavelId: ana.id,
      ativa: true,
      observacoes: 'Alta temporada de dezembro a março.',
    })
    const loft = salvarCasa({
      nome: 'Loft Centro',
      codigo: 'LC-02',
      endereco: 'Rua Felipe Schmidt, 340, ap. 802',
      cidade: 'Florianópolis',
      uf: 'SC',
      quartos: 1,
      responsavelId: carlos.id,
      ativa: true,
      observacoes: '',
    })

    const exemplos = [
      [beira.id, 'Smart TV 50"', 'Eletrônico', 'Sala', 1, 'Bom', 2400, 'RFID-0001'],
      [beira.id, 'Sofá retrátil 3 lugares', 'Móvel', 'Sala', 1, 'Bom', 3200, 'RFID-0002'],
      [beira.id, 'Geladeira Frost Free', 'Eletrodoméstico', 'Cozinha', 1, 'Novo', 4100, 'RFID-0003'],
      [beira.id, 'Jogo de cama queen', 'Cama e banho', 'Quarto', 4, 'Regular', 180, ''],
      [beira.id, 'Cadeira de praia', 'Outro', 'Área externa', 6, 'Danificado', 90, ''],
      [loft.id, 'Micro-ondas 20L', 'Eletrodoméstico', 'Cozinha', 1, 'Bom', 650, 'RFID-0101'],
      [loft.id, 'Cafeteira expresso', 'Eletrodoméstico', 'Cozinha', 1, 'Novo', 480, 'RFID-0102'],
      [loft.id, 'Cama box casal', 'Móvel', 'Quarto', 1, 'Bom', 2100, ''],
      [loft.id, 'Toalha de banho', 'Cama e banho', 'Banheiro', 6, 'Faltando', 45, ''],
    ]

    exemplos.forEach(([casaId, nome, categoria, ambiente, quantidade, estado, valor, tag]) => {
      salvarItem({
        casaId,
        nome,
        categoria,
        ambiente,
        quantidade,
        estado,
        valorUnitario: valor,
        tagRfid: tag,
        numeroSerie: '',
        observacoes: '',
      })
    })
  }

  return {
    casas,
    responsaveis,
    itens,
    resumo,
    casaPorId,
    responsavelPorId,
    itensDaCasa,
    salvarCasa,
    removerCasa,
    salvarResponsavel,
    removerResponsavel,
    salvarItem,
    removerItem,
    tagRfidEmUso,
    limparTudo,
    carregarExemplo,
  }
}

export function formatarMoeda(valor) {
  return (Number(valor) || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}
