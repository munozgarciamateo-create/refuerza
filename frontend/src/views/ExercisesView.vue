<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import AppBar from '../components/AppBar.vue'
import ExerciseCard from '../components/ExerciseCard.vue'
import LoadState from '../components/LoadState.vue'
import { useLoader } from '../composables/useLoader.js'
import { fetchExercises, fetchExerciseTopics } from '../services/exercises.js'
import { EXERCISE_STATUS_LABELS } from '../utils/constants.js'
import { PANEL_ERRORS } from '../utils/errorMessages.js'

const ALL = ''

const router = useRouter()
const { data, estaCargando, loadError, load } = useLoader(fetchAll, PANEL_ERRORS)
const filters = reactive({ topicId: ALL, status: ALL })
const doneMessage = ref('')
const statusElement = ref(null)

// Se filtra aquí, sin volver a pedir la lista: funciona también con mala señal (RNF-03).
const visibleExercises = computed(() =>
  data.value.exercises.filter(
    ({ topicId, status }) =>
      [ALL, topicId].includes(filters.topicId) && [ALL, status].includes(filters.status),
  ),
)

// El título recibe el foco al aparecer para que el lector de pantalla lo anuncie.
const vFocus = { mounted: (element) => element.focus() }

async function fetchAll() {
  const [topics, exercises] = await Promise.all([fetchExerciseTopics(), fetchExercises()])
  return { topics, exercises }
}

function topicName(topicId) {
  return data.value.topics.find((topic) => topic.id === topicId)?.name ?? 'Tema'
}

// El mensaje recibe el foco: la tarjeta puede quedar oculta por el filtro.
async function replaceExercise(changed, message) {
  data.value.exercises = data.value.exercises.map((exercise) =>
    exercise.id === changed.id ? changed : exercise,
  )
  doneMessage.value = message
  await nextTick()
  statusElement.value?.focus()
}

function openNew() {
  router.push({ name: 'nuevo-ejercicio' })
}

function openEdit(exerciseId) {
  router.push({ name: 'editar-ejercicio', params: { exerciseId } })
}

function goToCourses() {
  router.push({ name: 'docente' })
}

onMounted(load)
</script>

<template>
  <main class="pantalla">
    <AppBar title="Panel del docente" />
    <h1
      v-focus
      tabindex="-1"
    >
      Mis ejercicios
    </h1>
    <LoadState
      :esta-cargando="estaCargando"
      :error-message="loadError"
      @retry="load"
    >
      <button
        type="button"
        class="boton boton-primario"
        @click="openNew"
      >
        Crear ejercicio
      </button>
      <p
        ref="statusElement"
        role="status"
        tabindex="-1"
      >
        {{ doneMessage }}
      </p>

      <p v-if="data.exercises.length === 0">
        Todavía no creaste ejercicios.
      </p>
      <template v-else>
        <div class="campo">
          <label for="filtro-tema">Tema</label>
          <select
            id="filtro-tema"
            v-model="filters.topicId"
          >
            <option :value="ALL">
              Todos los temas
            </option>
            <option
              v-for="topic in data.topics"
              :key="topic.id"
              :value="topic.id"
            >
              {{ topic.name }}
            </option>
          </select>
        </div>
        <div class="campo">
          <label for="filtro-estado">Estado</label>
          <select
            id="filtro-estado"
            v-model="filters.status"
          >
            <option :value="ALL">
              Todos los estados
            </option>
            <option
              v-for="(label, status) in EXERCISE_STATUS_LABELS"
              :key="status"
              :value="status"
            >
              {{ label }}
            </option>
          </select>
        </div>
        <p v-if="visibleExercises.length === 0">
          Ningún ejercicio coincide con los filtros.
        </p>
        <ExerciseCard
          v-for="exercise in visibleExercises"
          :key="exercise.id"
          :exercise="exercise"
          :topic-name="topicName(exercise.topicId)"
          @edit="openEdit(exercise.id)"
          @changed="replaceExercise"
        />
      </template>
    </LoadState>
    <button
      type="button"
      class="boton boton-secundario volver"
      @click="goToCourses"
    >
      Volver a mis cursos
    </button>
  </main>
</template>

<style scoped>
.volver {
  margin-top: 12px;
}
</style>
