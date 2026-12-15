<script setup>
import { computed, nextTick, ref } from 'vue'
import { archiveExercise, publishExercise } from '../services/exercises.js'
import {
  EXERCISE_STATUS,
  EXERCISE_STATUS_LABELS,
  LEVEL_LABELS,
  MESSAGES,
  MIN_PUBLISHED_TO_PRACTICE,
} from '../utils/constants.js'
import { EXERCISE_ERRORS, messageForError } from '../utils/errorMessages.js'
import { optionLabel } from '../utils/practice.js'

const props = defineProps({
  exercise: { type: Object, required: true },
  topicName: { type: String, required: true },
})
const emit = defineEmits(['edit', 'changed'])

// Único cambio de estado posible desde cada estado (RN-03). Un archivado no tiene ninguno.
const TRANSITIONS = Object.freeze({
  [EXERCISE_STATUS.DRAFT]: {
    label: 'Publicar',
    confirmLabel: 'Sí, publicar',
    warning:
      '¿Publicar este ejercicio? Saldrá en las prácticas de todos los cursos y ya no podrás editarlo.',
    run: publishExercise,
    doneMessage: MESSAGES.EXERCISE_PUBLISHED,
  },
  [EXERCISE_STATUS.PUBLISHED]: {
    label: 'Archivar',
    confirmLabel: 'Sí, archivar',
    warning: `¿Archivar este ejercicio? Dejará de salir en las prácticas y no se puede deshacer. Si el tema queda con menos de ${MIN_PUBLISHED_TO_PRACTICE} ejercicios publicados, no se podrá practicar.`,
    run: archiveExercise,
    doneMessage: MESSAGES.EXERCISE_ARCHIVED,
  },
})

const estaConfirmando = ref(false)
const estaEnviando = ref(false)
const errorMessage = ref('')
const actionButton = ref(null)

const transition = computed(() => TRANSITIONS[props.exercise.status])
const esBorrador = computed(() => props.exercise.status === EXERCISE_STATUS.DRAFT)
const summary = computed(() => {
  const { level, status } = props.exercise
  return `${props.topicName} · Nivel ${LEVEL_LABELS[level]} · ${EXERCISE_STATUS_LABELS[status]}`
})

// La pregunta recibe el foco para que el lector de pantalla la anuncie.
const vFocus = { mounted: (element) => element.focus() }

function askConfirmation() {
  errorMessage.value = ''
  estaConfirmando.value = true
}

// Los botones de confirmar desaparecen: el foco vuelve al de la acción para no perderse.
async function closeConfirmation() {
  estaConfirmando.value = false
  await nextTick()
  actionButton.value?.focus()
}

// Si sale bien, la lista muestra el mensaje y le pasa el foco.
async function confirm() {
  if (estaEnviando.value) return
  estaEnviando.value = true
  const { run, doneMessage } = transition.value
  try {
    const changed = await run(props.exercise.id)
    estaConfirmando.value = false
    emit('changed', changed, doneMessage)
  } catch (error) {
    errorMessage.value = messageForError(error, EXERCISE_ERRORS)
    await closeConfirmation()
  } finally {
    estaEnviando.value = false
  }
}
</script>

<template>
  <article class="tarjeta">
    <p class="texto-suave resumen">
      {{ summary }}
    </p>
    <h2>{{ exercise.statement }}</h2>
    <ul>
      <li
        v-for="(option, index) in exercise.options"
        :key="index"
        :class="{ correcta: index === exercise.correctOption }"
      >
        {{ optionLabel(index, option) }}
        <span v-if="index === exercise.correctOption">(correcta)</span>
      </li>
    </ul>
    <p class="explicacion">
      <strong>Por qué:</strong> {{ exercise.explanation }}
    </p>

    <p
      v-if="errorMessage"
      class="alerta-error"
      role="alert"
    >
      {{ errorMessage }}
    </p>

    <template v-if="estaConfirmando">
      <p
        v-focus
        class="nota"
        tabindex="-1"
      >
        {{ transition.warning }}
      </p>
      <button
        type="button"
        class="boton boton-primario"
        :disabled="estaEnviando"
        @click="confirm"
      >
        {{ estaEnviando ? 'Guardando…' : transition.confirmLabel }}
      </button>
      <button
        type="button"
        class="boton boton-secundario"
        :disabled="estaEnviando"
        @click="closeConfirmation"
      >
        Cancelar
      </button>
    </template>
    <template v-else>
      <button
        v-if="transition"
        ref="actionButton"
        type="button"
        class="boton"
        :class="esBorrador ? 'boton-primario' : 'boton-secundario'"
        @click="askConfirmation"
      >
        {{ transition.label }}
      </button>
      <button
        v-if="esBorrador"
        type="button"
        class="boton boton-secundario"
        @click="emit('edit')"
      >
        Editar
      </button>
    </template>
  </article>
</template>

<style scoped>
.tarjeta {
  margin-bottom: var(--espacio);
  padding: 12px;
  border: 1px solid var(--color-borde);
  border-radius: var(--radio);
  overflow-wrap: anywhere;
}

.resumen {
  margin: 0;
}

h2 {
  margin: 4px 0 8px;
  font-size: 1.125rem;
  white-space: pre-line;
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.correcta {
  font-weight: 600;
}

.explicacion {
  margin: 8px 0 12px;
  white-space: pre-line;
}
</style>
