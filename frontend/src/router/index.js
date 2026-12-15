import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import { HOME_BY_ROLE, HTTP_STATUS, ROLES } from '../utils/constants.js'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: { isPublic: true },
  },
  {
    path: '/docente',
    name: 'docente',
    component: () => import('../views/TeacherHomeView.vue'),
    meta: { role: ROLES.TEACHER },
  },
  // En la dirección van solo ids, nunca el nombre del estudiante (RN-10).
  {
    path: '/docente/cursos/:courseId(\\d+)',
    name: 'curso',
    component: () => import('../views/CourseProgressView.vue'),
    props: true,
    meta: { role: ROLES.TEACHER },
  },
  {
    path: '/docente/cursos/:courseId(\\d+)/estudiantes/nuevo',
    name: 'nuevo-estudiante',
    component: () => import('../views/CreateStudentView.vue'),
    props: true,
    meta: { role: ROLES.TEACHER },
  },
  {
    path: '/docente/cursos/:courseId(\\d+)/estudiantes/:studentId(\\d+)',
    name: 'estudiante',
    component: () => import('../views/StudentPracticesView.vue'),
    props: true,
    meta: { role: ROLES.TEACHER },
  },
  {
    path: '/docente/ejercicios',
    name: 'ejercicios',
    component: () => import('../views/ExercisesView.vue'),
    meta: { role: ROLES.TEACHER },
  },
  {
    path: '/docente/ejercicios/nuevo',
    name: 'nuevo-ejercicio',
    component: () => import('../views/ExerciseFormView.vue'),
    meta: { role: ROLES.TEACHER },
  },
  {
    path: '/docente/ejercicios/:exerciseId(\\d+)/editar',
    name: 'editar-ejercicio',
    component: () => import('../views/ExerciseFormView.vue'),
    props: true,
    meta: { role: ROLES.TEACHER },
  },
  {
    path: '/temas',
    name: 'temas',
    component: () => import('../views/StudentTopicsView.vue'),
    meta: { role: ROLES.STUDENT },
  },
  {
    path: '/practica/:id(\\d+)',
    name: 'practica',
    component: () => import('../views/PracticeView.vue'),
    props: true,
    meta: { role: ROLES.STUDENT },
  },
  // La raíz y cualquier ruta desconocida se resuelven en la guardia según la sesión.
  { path: '/:pathMatch(.*)*', name: 'inicio', component: { render: () => null } },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// Si hay token pero no usuario (p. ej. tras recargar), se pide a /auth/me.
// Solo un 401 cierra la sesión: con mala señal o un error del servidor se conserva
// el token y App.vue ofrece reintentar (RNF-03).
async function restoreSession(auth, to) {
  const necesitaUsuario = Boolean(auth.token) && !auth.user
  if (!necesitaUsuario) return
  try {
    await auth.loadMe()
  } catch (error) {
    const esTokenRechazado = error.response?.status === HTTP_STATUS.UNAUTHORIZED
    if (esTokenRechazado) auth.logout()
    else auth.esperarConexion(to.fullPath)
  }
}

// Un rol desconocido no tiene pantalla: se cierra la sesión para no entrar en un ciclo.
function homeFor(auth) {
  const home = HOME_BY_ROLE[auth.user.role]
  if (home) return { name: home }
  auth.logout()
  return { name: 'login' }
}

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await restoreSession(auth, to)
  if (auth.sinConexion) return false

  if (!auth.estaAutenticado) {
    return to.meta.isPublic ? true : { name: 'login' }
  }

  const esSuPantalla = to.meta.role === auth.user.role
  return esSuPantalla ? true : homeFor(auth)
})

export default router
