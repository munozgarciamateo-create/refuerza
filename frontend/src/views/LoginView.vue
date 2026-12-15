<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AppBar from '../components/AppBar.vue'
import { useAuthStore } from '../stores/auth.js'
import {
  HOME_BY_ROLE,
  HTTP_STATUS,
  LOGIN_ERRORS_WITH_SAFE_MESSAGE,
  MESSAGES,
} from '../utils/constants.js'

const auth = useAuthStore()
const router = useRouter()

const login = ref('')
const password = ref('')
const errorMessage = ref('')
const estaEnviando = ref(false)

// Solo se muestran los mensajes del backend pensados para el usuario (401 y 429);
// cualquier otro error se cambia por un texto simple, sin detalles técnicos.
function messageFor(error) {
  const status = error.response?.status
  if (LOGIN_ERRORS_WITH_SAFE_MESSAGE.includes(status)) return error.response.data.error
  if (status === HTTP_STATUS.BAD_REQUEST) return MESSAGES.INCOMPLETE_DATA
  return MESSAGES.NO_CONNECTION
}

async function submit() {
  const faltanDatos = !login.value.trim() || !password.value
  if (faltanDatos) {
    errorMessage.value = MESSAGES.INCOMPLETE_DATA
    return
  }
  errorMessage.value = ''
  estaEnviando.value = true
  try {
    await auth.login(login.value.trim(), password.value)
    await router.push({ name: HOME_BY_ROLE[auth.user.role] })
  } catch (error) {
    errorMessage.value = messageFor(error)
  } finally {
    password.value = ''
    estaEnviando.value = false
  }
}
</script>

<template>
  <main class="pantalla">
    <AppBar title="Refuerza" />
    <h1>Ingresa a practicar</h1>

    <form
      novalidate
      @submit.prevent="submit"
    >
      <div class="campo">
        <label for="login">Usuario o correo</label>
        <input
          id="login"
          v-model="login"
          type="text"
          name="login"
          autocomplete="username"
          autocapitalize="none"
          spellcheck="false"
          required
        >
      </div>

      <div class="campo">
        <label for="password">Contraseña</label>
        <input
          id="password"
          v-model="password"
          type="password"
          name="password"
          autocomplete="current-password"
          required
        >
      </div>

      <p
        v-if="errorMessage"
        class="alerta-error"
        role="alert"
      >
        {{ errorMessage }}
      </p>

      <button
        type="submit"
        class="boton boton-primario"
        :disabled="estaEnviando"
      >
        {{ estaEnviando ? 'Entrando…' : 'Entrar' }}
      </button>
    </form>

    <p>¿Olvidaste tu contraseña? Pídele a tu profe que la reinicie.</p>
    <p class="texto-suave">
      Sin correo ni datos personales: tu profe crea tu usuario.
    </p>
  </main>
</template>
