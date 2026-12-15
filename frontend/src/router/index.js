import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import { HOME_BY_ROLE, ROLES } from '../utils/constants.js'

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
  {
    path: '/temas',
    name: 'temas',
    component: () => import('../views/StudentTopicsView.vue'),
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
// Un token rechazado cierra la sesión.
async function restoreSession(auth) {
  const necesitaUsuario = Boolean(auth.token) && !auth.user
  if (!necesitaUsuario) return
  try {
    await auth.loadMe()
  } catch {
    auth.logout()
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
  await restoreSession(auth)

  if (!auth.estaAutenticado) {
    return to.meta.isPublic ? true : { name: 'login' }
  }

  const esSuPantalla = to.meta.role === auth.user.role
  return esSuPantalla ? true : homeFor(auth)
})

export default router
