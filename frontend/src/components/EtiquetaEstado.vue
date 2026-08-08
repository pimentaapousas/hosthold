<script setup>
import { computed } from 'vue'

const props = defineProps({
  estado: { type: String, required: true },
})

const classe = computed(() => {
  switch (props.estado) {
    case 'Novo':
    case 'Bom':
      return 'etiqueta-sucesso'
    case 'Regular':
      return 'etiqueta-alerta'
    case 'Danificado':
    case 'Faltando':
      return 'etiqueta-perigo'
    default:
      return 'etiqueta-neutra'
  }
})
</script>

<template>
  <span class="etiqueta" :class="classe">{{ estado }}</span>
</template>
