<script setup>
// Muestra "Cargando…", el error con "Reintentar" o, cuando ya hay datos, el contenido.
defineProps({
  estaCargando: { type: Boolean, required: true },
  errorMessage: { type: String, default: '' },
})
const emit = defineEmits(['retry'])
</script>

<template>
  <p
    v-if="estaCargando"
    role="status"
  >
    Cargando…
  </p>
  <template v-else-if="errorMessage">
    <p
      class="alerta-error"
      role="alert"
    >
      {{ errorMessage }}
    </p>
    <button
      type="button"
      class="boton boton-primario"
      @click="emit('retry')"
    >
      Reintentar
    </button>
  </template>
  <slot v-else />
</template>
