<script setup>
import { onMounted, onUnmounted } from 'vue'

defineProps({
  titulo: { type: String, required: true },
})

const emit = defineEmits(['fechar'])

function aoPressionarTecla(evento) {
  if (evento.key === 'Escape') emit('fechar')
}

onMounted(() => {
  document.addEventListener('keydown', aoPressionarTecla)
  document.body.style.overflow = 'hidden'
})

onUnmounted(() => {
  document.removeEventListener('keydown', aoPressionarTecla)
  document.body.style.overflow = ''
})
</script>

<template>
  <div class="modal-fundo" @click.self="emit('fechar')">
    <div class="modal" role="dialog" aria-modal="true">
      <header class="modal-topo">
        <h2 class="modal-titulo">{{ titulo }}</h2>
        <button class="modal-fechar" type="button" aria-label="Fechar" @click="emit('fechar')">
          ×
        </button>
      </header>

      <div class="modal-corpo">
        <slot />
      </div>

      <footer v-if="$slots.rodape" class="modal-rodape">
        <slot name="rodape" />
      </footer>
    </div>
  </div>
</template>
