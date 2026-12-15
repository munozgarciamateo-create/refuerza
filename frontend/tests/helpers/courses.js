// Datos ficticios y montaje compartidos por las pruebas del panel del docente.
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'

const Vacia = { template: '<div />' }

export const COURSES = [
  { id: 1, name: '3ro de Secundaria A', studentCount: 2 },
  { id: 5, name: '5to de Secundaria C', studentCount: 1 },
]

export function buildTopic(overrides = {}) {
  return {
    topicId: 1,
    topicName: 'Fracciones',
    status: 'needs_reinforcement',
    lastAccuracyPercent: 33,
    lastLevel: 1,
    completedSessions: 2,
    lastPracticeAt: '2026-12-10T15:20:00.000Z',
    ...overrides,
  }
}

export function buildNoPracticeTopic(overrides = {}) {
  return buildTopic({
    topicId: 2,
    topicName: 'Ecuaciones lineales',
    status: 'no_practice',
    lastAccuracyPercent: null,
    lastLevel: null,
    completedSessions: 0,
    lastPracticeAt: null,
    ...overrides,
  })
}

export function buildStudent(overrides = {}) {
  return {
    id: 3,
    displayName: 'Ana Q.',
    needsReinforcement: true,
    topics: [buildTopic(), buildNoPracticeTopic()],
    ...overrides,
  }
}

export function buildPractice(overrides = {}) {
  return {
    id: 9,
    topicId: 1,
    topicName: 'Fracciones',
    status: 'completed',
    answeredCount: 6,
    correctCount: 2,
    total: 6,
    accuracyPercent: 33,
    finalLevel: 1,
    needsReinforcement: true,
    startedAt: '2026-12-10T15:00:00.000Z',
    completedAt: '2026-12-10T15:20:00.000Z',
    ...overrides,
  }
}

// Abre `path` con `component` en la ruta `name`; las demás pantallas quedan vacías.
// `options.attachTo` pone la pantalla en el documento: hace falta para comprobar el foco.
export async function mountAt(path, name, component, options = {}) {
  const paths = {
    docente: '/docente',
    curso: '/docente/cursos/:courseId',
    'nuevo-estudiante': '/docente/cursos/:courseId/estudiantes/nuevo',
    estudiante: '/docente/cursos/:courseId/estudiantes/:studentId',
    ejercicios: '/docente/ejercicios',
    'nuevo-ejercicio': '/docente/ejercicios/nuevo',
    'editar-ejercicio': '/docente/ejercicios/:exerciseId/editar',
    login: '/login',
  }
  const routes = Object.entries(paths).map(([routeName, routePath]) => ({
    path: routePath,
    name: routeName,
    component: routeName === name ? component : Vacia,
    props: routeName === name,
  }))
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push(path)
  await router.isReady()
  const wrapper = mount(RouterView, { ...options, global: { plugins: [router] } })
  await flushPromises()
  return { wrapper, router }
}
