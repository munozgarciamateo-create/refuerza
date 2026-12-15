<script setup>
import { ref } from 'vue'
import LoadState from './LoadState.vue'
import { useLoader } from '../composables/useLoader.js'
import { createObservation, fetchObservations } from '../services/observations.js'
import { MESSAGES, OBSERVATION_MAX_LENGTH } from '../utils/constants.js'
import { messageForError, PANEL_ERRORS } from '../utils/errorMessages.js'
import { formatDate } from '../utils/progress.js'

const props = defineProps({
  courseId: { type: String, required: true },
  studentId: { type: String, required: true },
})

// El estado es local a propósito: al salir no queda ninguna observación en memoria.
const { data: observations, estaCargando, loadError, load } = useLoader(
  () => fetchObservations(props.courseId, props.studentId),
  PANEL_ERRORS,
)
const draft = ref('')
const errorMessage = ref('')
const savedMessage = ref('')
const estaGuardando = ref(false)

async function save(text) {
  estaGuardando.value = true
  try {
    const observation = await createObservation(props.courseId, props.studentId, text)
    observations.value = [observation, ...observations.value]
    draft.value = ''
    savedMessage.value = MESSAGES.OBSERVATION_SAVED
  } catch (error) {
    errorMessage.value = messageForError(error, PANEL_ERRORS)
  } finally {
    estaGuardando.value = false
  }
}

async function submit() {
  if (estaGuardando.value) return
  errorMessage.value = ''
  savedMessage.value = ''
  const text = draft.value.trim()
  if (text) {
    await save(text)
  } else {
    errorMessage.value = MESSAGES.EMPTY_OBSERVATION
  }
}

load()
</script>

<template>
  <section aria-labelledby="titulo-observaciones">
    <h2 id="titulo-observaciones">
      Observaciones privadas
    </h2>
    <p class="texto-suave">
      Solo tú las ves. Se guardan cifradas y no se pueden editar ni borrar.
    </p>
    <LoadState
      :esta-cargando="estaCargando"
      :error-message="loadError"
      @retry="load"
    >
      <form
        novalidate
        @submit.prevent="submit"
      >
        <div class="campo">
          <label for="observacion">Nueva observación (máximo {{ OBSERVATION_MAX_LENGTH }} caracteres)</label>
          <textarea
            id="observacion"
            v-model="draft"
            name="observacion"
            rows="4"
            autocomplete="off"
            :maxlength="OBSERVATION_MAX_LENGTH"
            :readonly="estaGuardando"
            required
          />
        </div>
        <p
          v-if="errorMessage"
          class="alerta-error"
          role="alert"
        >
          {{ errorMessage }}
        </p>
        <p role="status">
          {{ savedMessage }}
        </p>
        <button
          type="submit"
          class="boton boton-primario"
          :disabled="estaGuardando"
        >
          {{ estaGuardando ? 'Guardando…' : 'Guardar observación' }}
        </button>
      </form>
      <p v-if="observations.length === 0">
        Todavía no hay observaciones.
      </p>
      <ul
        v-else
        class="observaciones"
      >
        <li
          v-for="observation in observations"
          :key="observation.id"
          class="nota"
        >
          <p class="texto">
            {{ observation.text }}
          </p>
          <p class="texto-suave">
            {{ formatDate(observation.createdAt) }}
          </p>
        </li>
      </ul>
    </LoadState>
  </section>
</template>

<style scoped>
section {
  margin: 24px 0;
}

h2 {
  margin: 0;
  font-size: 1.25rem;
}

.observaciones {
  margin: var(--espacio) 0;
  padding: 0;
  list-style: none;
}

.nota {
  margin-bottom: 12px;
  overflow-wrap: anywhere;
}

.nota p {
  margin: 0;
}

/* Conserva los saltos de línea que escribió el docente, sin usar HTML. */
.texto {
  white-space: pre-line;
}
</style>
