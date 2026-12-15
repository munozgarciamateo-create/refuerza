<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import AppBar from './AppBar.vue'
import { useAuthStore } from '../stores/auth.js'

// Pantalla provisoria de bienvenida con botón "Salir" (la usan /docente y /temas).
const auth = useAuthStore()
const router = useRouter()

const greeting = computed(() => `Hola, ${auth.user?.displayName ?? ''}`)

function logout() {
  auth.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <main class="pantalla">
    <AppBar :title="greeting" />
    <slot />
    <button
      type="button"
      class="boton boton-secundario salir"
      @click="logout"
    >
      Salir
    </button>
  </main>
</template>

<style scoped>
.salir {
  margin-top: var(--espacio);
}
</style>
