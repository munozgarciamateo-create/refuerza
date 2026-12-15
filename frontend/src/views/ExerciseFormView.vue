<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppBar from '../components/AppBar.vue'
import LoadState from '../components/LoadState.vue'
import { useLoader } from '../composables/useLoader.js'
import { fetchExercise, fetchExerciseTopics, saveExercise } from '../services/exercises.js'
import {
  EXERCISE_STATUS,
  EXERCISE_TEXT_MAX_LENGTH,
  EXPLANATION_MAX_LENGTH,
  LEVEL_LABELS,
  OPTION_MAX_LENGTH,
} from '../utils/constants.js'
import { EXERCISE_ERRORS, messageForError, PANEL_ERRORS } from '../utils/errorMessages.js'
import { emptyExercise, findExerciseProblems, normalizeExercise } from '../utils/exercise.js'
import { optionLabel, optionLetter } from '../utils/practice.js'

// Sin exerciseId se crea un ejercicio; con exerciseId se edita ese borrador.
const props = defineProps({
  exerciseId: { type: String, default: '' },
})
const router = useRouter()

const { data, estaCargando, loadError, load } = useLoader(fetchAll, PANEL_ERRORS)
const form = reactive(emptyExercise())
const problems = ref({})
const errorMessage = ref('')
const estaGuardando = ref(false)

const levels = Object.entries(LEVEL_LABELS).map(([level, label]) => ({ level: Number(level), label }))
const title = computed(() => (props.exerciseId ? 'Editar ejercicio' : 'Crear ejercicio'))
const esEditable = computed(() => {
  const { exercise } = data.value
  return !exercise || exercise.status === EXERCISE_STATUS.DRAFT
})

// El título recibe el foco al aparecer para que el lector de pantalla lo anuncie.
const vFocus = { mounted: (element) => element.focus() }

async function fetchAll() {
  const [topics, exercise] = await Promise.all([
    fetchExerciseTopics(),
    props.exerciseId ? fetchExercise(props.exerciseId) : null,
  ])
  return { topics, exercise }
}

function fillForm({ exercise }) {
  Object.assign(form, exercise ? normalizeExercise(exercise) : emptyExercise())
  problems.value = {}
  errorMessage.value = ''
}

function describedBy(name, helpId = '') {
  const errorId = problems.value[name] ? `${name}-error` : ''
  return [helpId, errorId].filter(Boolean).join(' ') || undefined
}

function goToExercises() {
  router.push({ name: 'ejercicios' })
}

// Si se guardó, sigue bloqueado hasta cambiar de pantalla: otro clic crearía un duplicado.
async function save(exercise) {
  estaGuardando.value = true
  try {
    await saveExercise(props.exerciseId, exercise)
    goToExercises()
  } catch (error) {
    errorMessage.value = messageForError(error, EXERCISE_ERRORS)
    estaGuardando.value = false
  }
}

async function submit() {
  if (estaGuardando.value) return
  const exercise = normalizeExercise(form)
  errorMessage.value = ''
  problems.value = findExerciseProblems(exercise)
  const tieneProblemas = Object.keys(problems.value).length > 0
  if (tieneProblemas) return
  await save(exercise)
}

watch(data, fillForm)
watch(() => props.exerciseId, load, { immediate: true })
</script>

<template>
  <main class="pantalla">
    <AppBar title="Panel del docente" />
    <h1
      v-focus
      tabindex="-1"
    >
      {{ title }}
    </h1>
    <LoadState
      :esta-cargando="estaCargando"
      :error-message="loadError"
      @retry="load"
    >
      <p
        v-if="!esEditable"
        class="nota"
      >
        Solo se puede editar un ejercicio sin publicar.
      </p>
      <form
        v-else
        novalidate
        autocomplete="off"
        @submit.prevent="submit"
      >
        <div class="campo">
          <label for="topicId">Tema</label>
          <select
            id="topicId"
            v-model="form.topicId"
            required
            :aria-invalid="Boolean(problems.topicId)"
            :aria-describedby="describedBy('topicId')"
          >
            <option
              :value="null"
              disabled
            >
              Elige un tema
            </option>
            <option
              v-for="topic in data.topics"
              :key="topic.id"
              :value="topic.id"
            >
              {{ topic.name }}
            </option>
          </select>
          <p
            v-if="problems.topicId"
            id="topicId-error"
            class="error-campo"
          >
            {{ problems.topicId }}
          </p>
        </div>

        <div class="campo">
          <label for="level">Nivel</label>
          <select
            id="level"
            v-model="form.level"
          >
            <option
              v-for="{ level, label } in levels"
              :key="level"
              :value="level"
            >
              {{ label }}
            </option>
          </select>
        </div>

        <div class="campo">
          <label for="statement">Enunciado</label>
          <textarea
            id="statement"
            v-model="form.statement"
            rows="4"
            :maxlength="EXERCISE_TEXT_MAX_LENGTH"
            required
            :aria-invalid="Boolean(problems.statement)"
            :aria-describedby="describedBy('statement', 'statement-help')"
          />
          <p
            id="statement-help"
            class="ayuda-campo"
          >
            No escribas nombres ni datos de estudiantes: al publicarlo lo verán todos los cursos.
            {{ form.statement.length }} de {{ EXERCISE_TEXT_MAX_LENGTH }} caracteres.
          </p>
          <p
            v-if="problems.statement"
            id="statement-error"
            class="error-campo"
          >
            {{ problems.statement }}
          </p>
        </div>

        <fieldset
          class="campo"
          :aria-describedby="describedBy('options')"
        >
          <legend>Opciones de respuesta</legend>
          <div
            v-for="(_, index) in form.options"
            :key="index"
            class="opcion-texto"
          >
            <label :for="`option-${index}`">Opción {{ optionLetter(index) }}</label>
            <input
              :id="`option-${index}`"
              v-model="form.options[index]"
              type="text"
              :maxlength="OPTION_MAX_LENGTH"
              required
              :aria-invalid="Boolean(problems.options)"
            >
          </div>
          <p
            v-if="problems.options"
            id="options-error"
            class="error-campo"
          >
            {{ problems.options }}
          </p>
        </fieldset>

        <div class="campo">
          <label for="correctOption">Opción correcta</label>
          <select
            id="correctOption"
            v-model="form.correctOption"
            required
            :aria-invalid="Boolean(problems.correctOption)"
            :aria-describedby="describedBy('correctOption')"
          >
            <option
              :value="null"
              disabled
            >
              Elige la correcta
            </option>
            <option
              v-for="(option, index) in form.options"
              :key="index"
              :value="index"
            >
              {{ optionLabel(index, option) }}
            </option>
          </select>
          <p
            v-if="problems.correctOption"
            id="correctOption-error"
            class="error-campo"
          >
            {{ problems.correctOption }}
          </p>
        </div>

        <div class="campo">
          <label for="explanation">Explicación</label>
          <textarea
            id="explanation"
            v-model="form.explanation"
            rows="3"
            :maxlength="EXPLANATION_MAX_LENGTH"
            required
            :aria-invalid="Boolean(problems.explanation)"
            :aria-describedby="describedBy('explanation', 'explanation-help')"
          />
          <p
            id="explanation-help"
            class="ayuda-campo"
          >
            El estudiante la ve después de responder.
            {{ form.explanation.length }} de {{ EXPLANATION_MAX_LENGTH }} caracteres.
          </p>
          <p
            v-if="problems.explanation"
            id="explanation-error"
            class="error-campo"
          >
            {{ problems.explanation }}
          </p>
        </div>

        <p
          v-if="errorMessage"
          class="alerta-error"
          role="alert"
        >
          {{ errorMessage }}
        </p>
        <p class="texto-suave">
          Se guarda sin publicar. Lo publicas desde tu lista, después de revisarlo.
        </p>
        <button
          type="submit"
          class="boton boton-primario"
          :disabled="estaGuardando"
        >
          {{ estaGuardando ? 'Guardando…' : 'Guardar ejercicio' }}
        </button>
      </form>
    </LoadState>
    <button
      type="button"
      class="boton boton-secundario volver"
      @click="goToExercises"
    >
      Volver a mis ejercicios
    </button>
  </main>
</template>

<style scoped>
fieldset {
  min-width: 0;
  padding: 12px;
  border: 1px solid var(--color-borde);
  border-radius: var(--radio);
}

.opcion-texto {
  margin-bottom: 12px;
}

.volver {
  margin-top: 12px;
}
</style>
