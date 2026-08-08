<script setup>
defineProps({
  icone: { type: String, default: '▦' },
  titulo: { type: String, required: true },
  descricao: { type: String, default: '' },
})
</script>

<template>
  <div class="vazio">
    <div class="vazio-icone">{{ icone }}</div>
    <div class="vazio-titulo">{{ titulo }}</div>
    <div v-if="descricao">{{ descricao }}</div>
    <div v-if="$slots.default" class="vazio-acao">
      <slot />
    </div>
  </div>
</template>
