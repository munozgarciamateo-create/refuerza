<script setup>
import { computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppBar from '../components/AppBar.vue'
import LoadState from '../components/LoadState.vue'
import StudentProgressCard from '../components/StudentProgressCard.vue'
import { useLoader } from '../composables/useLoader.js'
import { fetchCourseProgress } from '../services/courses.js'
import { PANEL_ERRORS } from '../utils/errorMessages.js'
import { splitByReinforcement } from '../utils/progress.js'

const props = defineProps({
  courseId: { type: String, required: true },
})
const router = useRouter()

// El estado es local a propósito: al salir no quedan nombres de estudiantes en memoria.
const { data: course, estaCargando, loadError, load } = useLoader(
  () => fetchCourseProgress(props.courseId),
  PANEL_ERRORS,
)

const groups = computed(() => {
  const { needingHelp, others } = splitByReinforcement(course.value.students)
  return [
    { title: `Necesitan refuerzo (${needingHelp.length})`, students: needingHelp },
    { title: `Los demás estudiantes (${others.length})`, students: others },
  ].filter((group) => group.students.length > 0)
})

// El título recibe el foco al aparecer para que el lector de pantalla lo anuncie.
const vFocus = { mounted: (element) => element.focus() }

function openStudent(studentId) {
  router.push({ name: 'estudiante', params: { courseId: props.courseId, studentId } })
}

function openNewStudent() {
  router.push({ name: 'nuevo-estudiante', params: { courseId: props.courseId } })
}

function goToCourses() {
  router.push({ name: 'docente' })
}

watch(() => props.courseId, load, { immediate: true })
</script>

<template>
  <main class="pantalla">
    <AppBar title="Panel del docente" />
    <LoadState
      :esta-cargando="estaCargando"
      :error-message="loadError"
      @retry="load"
    >
      <h1
        v-focus
        tabindex="-1"
      >
        {{ course.courseName }}
      </h1>
      <p v-if="course.students.length === 0">
        Este curso todavía no tiene estudiantes.
      </p>
      <section
        v-for="group in groups"
        :key="group.title"
      >
        <h2 class="grupo">
          {{ group.title }}
        </h2>
        <StudentProgressCard
          v-for="student in group.students"
          :key="student.id"
          :student="student"
          @select="openStudent(student.id)"
        />
      </section>
      <button
        type="button"
        class="boton boton-primario"
        @click="openNewStudent"
      >
        Crear cuenta de estudiante
      </button>
    </LoadState>
    <button
      type="button"
      class="boton boton-secundario"
      @click="goToCourses"
    >
      Volver a mis cursos
    </button>
  </main>
</template>

<style scoped>
.grupo {
  margin: var(--espacio) 0 8px;
  font-size: 1.125rem;
}
</style>
