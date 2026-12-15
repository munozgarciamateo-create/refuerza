<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import GreetingScreen from '../components/GreetingScreen.vue'
import { fetchTopics, startOrResumeSession } from '../services/practice.js'
import { START_ERRORS, messageForError } from '../utils/errorMessages.js'
import { groupBySubject } from '../utils/practice.js'

const router = useRouter()

const topics = ref([])
const estaCargando = ref(true)
const estaIniciando = ref(false)
const loadError = ref('')
const startError = ref('')

const groups = computed(() => groupBySubject(topics.value))

async function loadTopics() {
  estaCargando.value = true
  loadError.value = ''
  try {
    topics.value = await fetchTopics()
  } catch (error) {
    loadError.value = messageForError(error)
  } finally {
    estaCargando.value = false
  }
}

async function practice(topicId) {
  estaIniciando.value = true
  startError.value = ''
  try {
    const id = await startOrResumeSession(topicId)
    await router.push({ name: 'practica', params: { id } })
  } catch (error) {
    startError.value = messageForError(error, START_ERRORS)
  } finally {
    estaIniciando.value = false
  }
}

onMounted(loadTopics)
</script>

<template>
  <GreetingScreen>
    <h1>¿Qué quieres practicar?</h1>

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
        @click="loadTopics"
      >
        Reintentar
      </button>
    </template>

    <template v-else>
      <p
        v-if="startError"
        class="alerta-error"
        role="alert"
      >
        {{ startError }}
      </p>
      <p v-if="groups.length === 0">
        Todavía no hay temas para practicar.
      </p>
      <section
        v-for="group in groups"
        :key="group.subject"
      >
        <h2 class="materia">
          {{ group.label }}
        </h2>
        <button
          v-for="topic in group.topics"
          :key="topic.id"
          type="button"
          class="opcion"
          :disabled="estaIniciando"
          @click="practice(topic.id)"
        >
          {{ topic.name }} <span aria-hidden="true">›</span>
        </button>
      </section>
    </template>

    <p class="aviso">
      Esta práctica no afecta tu nota.
    </p>
  </GreetingScreen>
</template>

<style scoped>
.materia {
  margin: var(--espacio) 0 8px;
  color: var(--color-texto-suave);
  font-size: 1rem;
  font-weight: 400;
}
</style>
