<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AnswerResult from '../components/AnswerResult.vue'
import AppBar from '../components/AppBar.vue'
import QuestionCard from '../components/QuestionCard.vue'
import SessionSummary from '../components/SessionSummary.vue'
import {
  fetchNextStep,
  fetchPractice,
  isConflict,
  sendAnswer,
  startOrResumeSession,
} from '../services/practice.js'
import { PRACTICE_ERRORS, START_ERRORS, messageForError } from '../utils/errorMessages.js'
import { estaTerminada, levelChangeMessage } from '../utils/practice.js'

const props = defineProps({
  id: { type: String, required: true },
})
const router = useRouter()

// El estado es local a propósito: al salir no quedan respuestas en memoria.
const session = ref(null)
const question = ref(null)
const result = ref(null)
const levelMessage = ref('')
const estaCargando = ref(true)
const estaEnviando = ref(false)
const estaIniciando = ref(false)
const loadError = ref('')
const actionError = ref('')

const muestraResumen = computed(() => Boolean(session.value) && !question.value)
const title = computed(() => {
  if (estaCargando.value || loadError.value) return 'Práctica'
  return muestraResumen.value ? 'Terminaste' : session.value.topicName
})

function showStep(step) {
  session.value = step.session
  question.value = step.question
}

// Ejecuta una carga e ignora su respuesta si mientras tanto se abrió otra práctica.
async function load(fetchStep) {
  const requestedId = props.id
  const sigueVigente = () => requestedId === props.id
  estaCargando.value = true
  loadError.value = ''
  actionError.value = ''
  result.value = null
  try {
    const step = await fetchStep()
    if (sigueVigente()) showStep(step)
  } catch (error) {
    if (sigueVigente()) loadError.value = messageForError(error, PRACTICE_ERRORS)
  } finally {
    if (sigueVigente()) estaCargando.value = false
  }
}

function openPractice() {
  return load(() => fetchPractice(props.id))
}

function goNext() {
  if (estaTerminada(session.value)) {
    showStep({ session: session.value, question: null })
    return
  }
  load(() => fetchNextStep(session.value))
}

// Un 409 (práctica terminada o pregunta ya respondida) se resuelve releyendo la sesión.
async function handleAnswerError(error) {
  if (isConflict(error)) await openPractice()
  else actionError.value = messageForError(error, PRACTICE_ERRORS)
}

async function answer(chosenOption) {
  const requestedId = props.id
  estaEnviando.value = true
  actionError.value = ''
  try {
    const { exerciseId } = question.value
    const data = await sendAnswer(requestedId, { exerciseId, chosenOption })
    if (requestedId !== props.id) return
    levelMessage.value = levelChangeMessage(session.value.currentLevel, data.session.currentLevel)
    result.value = data
    session.value = data.session
  } catch (error) {
    if (requestedId === props.id) await handleAnswerError(error)
  } finally {
    estaEnviando.value = false
  }
}

async function keepPracticing() {
  estaIniciando.value = true
  actionError.value = ''
  try {
    const id = await startOrResumeSession(session.value.topicId)
    await router.push({ name: 'practica', params: { id } })
  } catch (error) {
    actionError.value = messageForError(error, START_ERRORS)
  } finally {
    estaIniciando.value = false
  }
}

function goToTopics() {
  router.push({ name: 'temas' })
}

// "Seguir practicando" cambia el id sin volver a montar la vista.
watch(() => props.id, openPractice, { immediate: true })
</script>

<template>
  <main class="pantalla">
    <AppBar :title="title" />

    <p
      v-if="estaCargando"
      role="status"
    >
      Cargando…
    </p>

    <template v-else-if="loadError">
      <p
        class="alerta-error"
        role="alert"
      >
        {{ loadError }}
      </p>
      <button
        type="button"
        class="boton boton-primario"
        @click="openPractice"
      >
        Reintentar
      </button>
      <button
        type="button"
        class="boton boton-secundario"
        @click="goToTopics"
      >
        Volver a temas
      </button>
    </template>

    <SessionSummary
      v-else-if="muestraResumen"
      :session="session"
      :esta-iniciando="estaIniciando"
      :error-message="actionError"
      @continue="keepPracticing"
      @exit="goToTopics"
    />

    <AnswerResult
      v-else-if="result"
      :question="question"
      :result="result"
      :level-message="levelMessage"
      :es-ultima="estaTerminada(session)"
      @next="goNext"
    />

    <QuestionCard
      v-else
      :key="question.exerciseId"
      :question="question"
      :level="session.currentLevel"
      :esta-enviando="estaEnviando"
      :error-message="actionError"
      @answer="answer"
    />
  </main>
</template>
