<script setup>
// Importado de forma directa (no diferida): sin señal no se podría descargar.
import ConnectionError from './components/ConnectionError.vue'
import { useAuthStore } from './stores/auth.js'

const auth = useAuthStore()
</script>

<template>
  <ConnectionError v-if="auth.sinConexion" />
  <RouterView v-else />
</template>
