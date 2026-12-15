<script setup>
import { ref } from 'vue'
import { resetStudentPassword } from '../services/courses.js'
import { RESET_PASSWORD_ERRORS, messageForError } from '../utils/errorMessages.js'

const props = defineProps({
  courseId: { type: String, required: true },
  studentId: { type: String, required: true },
  displayName: { type: String, required: true },
})

// La contraseña temporal vive solo aquí: se pierde al cerrarla o al salir de la pantalla.
const temporaryPassword = ref('')
const estaConfirmando = ref(false)
const estaEnviando = ref(false)
const errorMessage = ref('')

// El texto nuevo recibe el foco para que el lector de pantalla lo anuncie.
const vFocus = { mounted: (element) => element.focus() }

function askConfirmation() {
  errorMessage.value = ''
  estaConfirmando.value = true
}

async function reset() {
  if (estaEnviando.value) return
  estaEnviando.value = true
  errorMessage.value = ''
  try {
    temporaryPassword.value = await resetStudentPassword(props.courseId, props.studentId)
  } catch (error) {
    errorMessage.value = messageForError(error, RESET_PASSWORD_ERRORS)
  } finally {
    estaConfirmando.value = false
    estaEnviando.value = false
  }
}
</script>

<template>
  <section class="reinicio">
    <template v-if="temporaryPassword">
      <div
        v-focus
        class="aviso"
        tabindex="-1"
      >
        <p>Contraseña temporal de {{ displayName }}:</p>
        <p class="clave">
          {{ temporaryPassword }}
        </p>
        <p>Anótala ahora y entrégasela en clase: no se volverá a mostrar.</p>
      </div>
      <button
        type="button"
        class="boton boton-primario"
        @click="temporaryPassword = ''"
      >
        Ya la anoté
      </button>
    </template>

    <template v-else-if="estaConfirmando">
      <p
        v-focus
        class="nota"
        tabindex="-1"
      >
        ¿Reiniciar la contraseña de {{ displayName }}? La contraseña anterior dejará de funcionar.
      </p>
      <button
        type="button"
        class="boton boton-primario"
        :disabled="estaEnviando"
        @click="reset"
      >
        {{ estaEnviando ? 'Reiniciando…' : 'Sí, reiniciar' }}
      </button>
      <button
        type="button"
        class="boton boton-secundario"
        :disabled="estaEnviando"
        @click="estaConfirmando = false"
      >
        Cancelar
      </button>
    </template>

    <template v-else>
      <p
        v-if="errorMessage"
        class="alerta-error"
        role="alert"
      >
        {{ errorMessage }}
      </p>
      <button
        type="button"
        class="boton boton-secundario"
        @click="askConfirmation"
      >
        Reiniciar la contraseña
      </button>
    </template>
  </section>
</template>

<style scoped>
.reinicio {
  margin: var(--espacio) 0 12px;
}

.aviso {
  margin-bottom: 12px;
}

.aviso p {
  margin: 0;
}

.clave {
  font-family: ui-monospace, Menlo, Consolas, monospace;
  font-size: 1.5rem;
  letter-spacing: 0.1em;
  overflow-wrap: anywhere;
}
</style>
