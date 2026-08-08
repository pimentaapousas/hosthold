<script setup>
import { computed } from 'vue'
import EstadoVazio from '../components/EstadoVazio.vue'
import EtiquetaEstado from '../components/EtiquetaEstado.vue'
import { useInventario, formatarMoeda } from '../stores/inventario'

const { casas, itens, resumo, itensDaCasa, responsavelPorId, carregarExemplo, limparTudo } =
  useInventario()

const vazio = computed(() => !casas.value.length && !itens.value.length)

const cobertura = computed(() =>
  resumo.value.totalRegistros
    ? Math.round((resumo.value.comTag / resumo.value.totalRegistros) * 100)
    : 0,
)

const casasResumo = computed(() =>
  casas.value
    .map((casa) => {
      const lista = itensDaCasa(casa.id)
      return {
        casa,
        registros: lista.length,
        unidades: lista.reduce((total, i) => total + (Number(i.quantidade) || 0), 0),
        valor: lista.reduce(
          (total, i) => total + (Number(i.valorUnitario) || 0) * (Number(i.quantidade) || 0),
          0,
        ),
        atencao: lista.filter((i) => ['Danificado', 'Faltando'].includes(i.estado)).length,
      }
    })
    .sort((a, b) => b.valor - a.valor),
)

const itensAtencao = computed(() =>
  itens.value.filter((i) => ['Danificado', 'Faltando'].includes(i.estado)),
)

function confirmarLimpeza() {
  if (confirm('Isso apaga todas as casas, responsáveis e itens deste navegador. Continuar?')) {
    limparTudo()
  }
}
</script>

<template>
  <div>
    <header class="pagina-topo">
      <div>
        <h1 class="pagina-titulo">Painel</h1>
        <p class="pagina-descricao">Visão geral do patrimônio das suas casas.</p>
      </div>
      <div class="grupo-botoes">
        <button v-if="vazio" class="botao" @click="carregarExemplo">Carregar dados de exemplo</button>
        <button v-else class="botao botao-perigo" @click="confirmarLimpeza">Limpar dados</button>
        <RouterLink to="/casas" class="botao botao-primario">+ Nova casa</RouterLink>
      </div>
    </header>

    <div v-if="vazio" class="cartao">
      <EstadoVazio
        icone="◈"
        titulo="Tudo pronto para começar"
        descricao="Cadastre as casas, os responsáveis pela verificação e os itens de cada imóvel."
      >
        <div class="grupo-botoes" style="justify-content: center">
          <RouterLink to="/casas" class="botao botao-primario">Cadastrar primeira casa</RouterLink>
          <button class="botao" @click="carregarExemplo">Ver com dados de exemplo</button>
        </div>
      </EstadoVazio>
    </div>

    <template v-else>
      <div class="grade-indicadores">
        <div class="indicador">
          <div class="indicador-rotulo">Casas</div>
          <div class="indicador-valor">{{ resumo.totalCasas }}</div>
          <div class="indicador-nota">{{ resumo.totalResponsaveis }} responsáveis cadastrados</div>
        </div>
        <div class="indicador">
          <div class="indicador-rotulo">Itens no inventário</div>
          <div class="indicador-valor">{{ resumo.totalItens }}</div>
          <div class="indicador-nota">{{ resumo.totalRegistros }} registros distintos</div>
        </div>
        <div class="indicador">
          <div class="indicador-rotulo">Patrimônio estimado</div>
          <div class="indicador-valor">{{ formatarMoeda(resumo.valorTotal) }}</div>
          <div class="indicador-nota">Soma de todas as casas</div>
        </div>
        <div class="indicador">
          <div class="indicador-rotulo">Cobertura RFID</div>
          <div class="indicador-valor">{{ cobertura }}%</div>
          <div class="indicador-nota">{{ resumo.semTag }} itens ainda sem etiqueta</div>
          <div class="barra-progresso"><span :style="{ width: `${cobertura}%` }" /></div>
        </div>
      </div>

      <div class="aviso">
        <span>ℹ</span>
        <span>
          Fase 1 do MVP: cadastro manual. Quando o leitor RFID chegar, as leituras vão comparar as
          tags encontradas com este inventário para gerar o relatório de conferência.
        </span>
      </div>

      <div class="pilha">
        <div class="cartao">
          <div class="cartao-titulo">
            <span>Patrimônio por casa</span>
            <RouterLink to="/casas" class="botao botao-texto">Ver todas</RouterLink>
          </div>

          <EstadoVazio v-if="!casasResumo.length" icone="⌂" titulo="Nenhuma casa cadastrada" />

          <div v-else class="tabela-rolagem">
            <table class="tabela">
              <thead>
                <tr>
                  <th>Casa</th>
                  <th>Responsável</th>
                  <th class="celula-direita">Itens</th>
                  <th class="celula-direita">Patrimônio</th>
                  <th>Atenção</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="linha in casasResumo" :key="linha.casa.id">
                  <td>
                    <RouterLink :to="`/casas/${linha.casa.id}`" class="celula-principal">
                      {{ linha.casa.nome }}
                    </RouterLink>
                    <div class="celula-secundaria">
                      {{ [linha.casa.cidade, linha.casa.uf].filter(Boolean).join('/') || '—' }}
                    </div>
                  </td>
                  <td class="celula-secundaria">
                    {{
                      linha.casa.responsavelId && responsavelPorId(linha.casa.responsavelId)
                        ? responsavelPorId(linha.casa.responsavelId).nome
                        : 'Não atribuído'
                    }}
                  </td>
                  <td class="celula-direita">{{ linha.unidades }}</td>
                  <td class="celula-direita">{{ formatarMoeda(linha.valor) }}</td>
                  <td>
                    <span v-if="linha.atencao" class="etiqueta etiqueta-perigo">
                      {{ linha.atencao }} item(ns)
                    </span>
                    <span v-else class="etiqueta etiqueta-sucesso">Em ordem</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div v-if="itensAtencao.length" class="cartao">
          <div class="cartao-titulo">
            <span>Itens que precisam de atenção</span>
            <RouterLink to="/itens" class="botao botao-texto">Ver inventário</RouterLink>
          </div>
          <div class="tabela-rolagem">
            <table class="tabela">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Casa</th>
                  <th>Ambiente</th>
                  <th class="celula-direita">Qtd.</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in itensAtencao" :key="item.id">
                  <td class="celula-principal">{{ item.nome }}</td>
                  <td>
                    <RouterLink :to="`/casas/${item.casaId}`">
                      {{ casasResumo.find((l) => l.casa.id === item.casaId)?.casa.nome ?? '—' }}
                    </RouterLink>
                  </td>
                  <td>{{ item.ambiente }}</td>
                  <td class="celula-direita">{{ item.quantidade }}</td>
                  <td><EtiquetaEstado :estado="item.estado" /></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
