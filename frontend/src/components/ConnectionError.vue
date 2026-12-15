<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AppBar from './AppBar.vue'
import { useAuthStore } from '../stores/auth.js'
import { MESSAGES } from '../utils/constants.js'

const auth = useAuthStore()
const router = useRouter()
const estaReintentando = ref(false)

// La guardia del router vuelve a pedir /auth/me y, si responde, abre la ruta pendiente.
async function retry() {
  estaReintentando.value = true
  try {
    await router.replace(auth.rutaPendiente)
  } finally {
    estaReintentando.value = false
  }
}
</script>

<template>
  <main class="pantalla">
    <AppBar title="Refuerza" />
    <p
      class="alerta-error"
      role="alert"
    >
      {{ MESSAGES.OFFLINE }}
    </p>
    <button
      type="button"
      class="boton boton-primario"
      :disabled="estaReintentando"
      @click="retry"
    >
      {{ estaReintentando ? 'Reintentando…' : 'Reintentar' }}
    </button>
  </main>
</template>
