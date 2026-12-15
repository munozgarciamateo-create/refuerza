<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import AppBar from '../components/AppBar.vue'
import { createStudent } from '../services/courses.js'
import { MIN_PASSWORD_LENGTH } from '../utils/constants.js'
import { CREATE_STUDENT_ERRORS, messageForError } from '../utils/errorMessages.js'
import { findStudentProblems, normalizeStudent } from '../utils/student.js'

const props = defineProps({
  courseId: { type: String, required: true },
})
const router = useRouter()

// Solo los datos mínimos del estudiante (RN-01): sin correo ni apellido completo.
const FIELDS = [
  { name: 'displayName', label: 'Nombre e inicial del apellido', help: 'Por ejemplo: Carla R.' },
  { name: 'username', label: 'Usuario', help: 'Por ejemplo: carla.r' },
  {
    name: 'password',
    label: 'Contraseña inicial',
    help: `Al menos ${MIN_PASSWORD_LENGTH} caracteres. Anótala para entregársela en clase.`,
  },
]
const EMPTY_FORM = Object.freeze({ displayName: '', username: '', password: '' })

const form = reactive({ ...EMPTY_FORM })
const problems = ref({})
const errorMessage = ref('')
const estaEnviando = ref(false)
const created = ref(null)

// El título recibe el foco al aparecer para que el lector de pantalla lo anuncie.
const vFocus = { mounted: (element) => element.focus() }

function describedBy(name) {
  return problems.value[name] ? `${name}-help ${name}-error` : `${name}-help`
}

async function send(student) {
  estaEnviando.value = true
  try {
    created.value = await createStudent(props.courseId, student)
    Object.assign(form, EMPTY_FORM)
  } catch (error) {
    errorMessage.value = messageForError(error, CREATE_STUDENT_ERRORS)
  } finally {
    estaEnviando.value = false
  }
}

async function submit() {
  if (estaEnviando.value) return
  const student = normalizeStudent(form)
  errorMessage.value = ''
  problems.value = findStudentProblems(student)
  const tieneProblemas = Object.keys(problems.value).length > 0
  if (tieneProblemas) return
  await send(student)
}

function goToCourse() {
  router.push({ name: 'curso', params: { courseId: props.courseId } })
}
</script>

<template>
  <main class="pantalla">
    <AppBar title="Panel del docente" />

    <template v-if="created">
      <h1
        v-focus
        tabindex="-1"
      >
        Cuenta creada
      </h1>
      <p class="nota">
        {{ created.displayName }} ya puede entrar con el usuario <strong>{{ created.username }}</strong>
        y la contraseña que escribiste.
      </p>
      <button
        type="button"
        class="boton boton-primario"
        @click="created = null"
      >
        Crear otra cuenta
      </button>
    </template>

    <template v-else>
      <h1
        v-focus
        tabindex="-1"
      >
        Crear cuenta de estudiante
      </h1>
      <form
        novalidate
        autocomplete="off"
        @submit.prevent="submit"
      >
        <div
          v-for="field in FIELDS"
          :key="field.name"
          class="campo"
        >
          <label :for="field.name">{{ field.label }}</label>
          <input
            :id="field.name"
            v-model="form[field.name]"
            type="text"
            :name="field.name"
            autocomplete="off"
            :autocapitalize="field.name === 'displayName' ? 'words' : 'none'"
            spellcheck="false"
            required
            :aria-invalid="Boolean(problems[field.name])"
            :aria-describedby="describedBy(field.name)"
          >
          <p
            :id="`${field.name}-help`"
            class="ayuda-campo"
          >
            {{ field.help }}
          </p>
          <p
            v-if="problems[field.name]"
            :id="`${field.name}-error`"
            class="error-campo"
          >
            {{ problems[field.name] }}
          </p>
        </div>

        <p
          v-if="errorMessage"
          class="alerta-error"
          role="alert"
        >
          {{ errorMessage }}
        </p>

        <button
          type="submit"
          class="boton boton-primario"
          :disabled="estaEnviando"
        >
          {{ estaEnviando ? 'Creando…' : 'Crear cuenta' }}
        </button>
      </form>
    </template>

    <button
      type="button"
      class="boton boton-secundario volver"
      @click="goToCourse"
    >
      Volver al curso
    </button>
  </main>
</template>

<style scoped>
.volver {
  margin-top: 12px;
}
</style>
