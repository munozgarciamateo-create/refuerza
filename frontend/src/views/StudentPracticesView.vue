<script setup>
import { watch } from 'vue'
import { useRouter } from 'vue-router'
import AppBar from '../components/AppBar.vue'
import LoadState from '../components/LoadState.vue'
import PracticeSummaryItem from '../components/PracticeSummaryItem.vue'
import ResetPassword from '../components/ResetPassword.vue'
import StudentObservations from '../components/StudentObservations.vue'
import { useLoader } from '../composables/useLoader.js'
import { fetchStudentPractices } from '../services/courses.js'
import { PANEL_ERRORS } from '../utils/errorMessages.js'

const props = defineProps({
  courseId: { type: String, required: true },
  studentId: { type: String, required: true },
})
const router = useRouter()

// El estado es local a propósito: al salir no quedan datos del estudiante en memoria.
const { data: detail, estaCargando, loadError, load } = useLoader(
  () => fetchStudentPractices(props.courseId, props.studentId),
  PANEL_ERRORS,
)

// El título recibe el foco al aparecer para que el lector de pantalla lo anuncie.
const vFocus = { mounted: (element) => element.focus() }

function goToCourse() {
  router.push({ name: 'curso', params: { courseId: props.courseId } })
}

watch(() => [props.courseId, props.studentId], load, { immediate: true })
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
        Prácticas de {{ detail.student.displayName }}
      </h1>
      <p v-if="detail.sessions.length === 0">
        Todavía no practicó.
      </p>
      <ul
        v-else
        class="practicas"
      >
        <PracticeSummaryItem
          v-for="session in detail.sessions"
          :key="session.id"
          :session="session"
        />
      </ul>
      <ResetPassword
        :key="detail.student.id"
        :course-id="courseId"
        :student-id="studentId"
        :display-name="detail.student.displayName"
      />
      <StudentObservations
        :course-id="courseId"
        :student-id="studentId"
      />
    </LoadState>
    <button
      type="button"
      class="boton boton-secundario"
      @click="goToCourse"
    >
      Volver al curso
    </button>
  </main>
</template>

<style scoped>
.practicas {
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
