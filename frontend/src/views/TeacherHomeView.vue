<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import GreetingScreen from '../components/GreetingScreen.vue'
import LoadState from '../components/LoadState.vue'
import { useLoader } from '../composables/useLoader.js'
import { fetchCourses } from '../services/courses.js'
import { PANEL_ERRORS } from '../utils/errorMessages.js'
import { studentCountText } from '../utils/progress.js'

const router = useRouter()
const { data: courses, estaCargando, loadError, load } = useLoader(fetchCourses, PANEL_ERRORS)

function openCourse(courseId) {
  router.push({ name: 'curso', params: { courseId } })
}

function openExercises() {
  router.push({ name: 'ejercicios' })
}

onMounted(load)
</script>

<template>
  <GreetingScreen>
    <h1>Tus cursos</h1>
    <LoadState
      :esta-cargando="estaCargando"
      :error-message="loadError"
      @retry="load"
    >
      <p v-if="courses.length === 0">
        Todavía no tienes cursos.
      </p>
      <button
        v-for="course in courses"
        :key="course.id"
        type="button"
        class="opcion"
        @click="openCourse(course.id)"
      >
        <strong>{{ course.name }}</strong> · {{ studentCountText(course.studentCount) }}
        <span aria-hidden="true">›</span>
      </button>
    </LoadState>
    <button
      type="button"
      class="boton boton-primario"
      @click="openExercises"
    >
      Mis ejercicios
    </button>
  </GreetingScreen>
</template>
