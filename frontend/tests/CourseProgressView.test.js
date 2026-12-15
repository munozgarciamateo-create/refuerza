import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

vi.mock('../src/services/api.js', () => ({
  default: { get: vi.fn(), post: vi.fn() },
  setUnauthorizedHandler: vi.fn(),
}))

import api from '../src/services/api.js'
import { TOKEN_STORAGE_KEY } from '../src/utils/constants.js'
import CourseProgressView from '../src/views/CourseProgressView.vue'
import {
  COURSES,
  buildNoPracticeTopic,
  buildStudent,
  buildTopic,
  mountAt,
} from './helpers/courses.js'
import { buttonWithText, httpError } from './helpers/practice.js'

const LUIS = buildStudent({
  id: 4,
  displayName: 'Luis M.',
  needsReinforcement: false,
  topics: [buildTopic({ status: 'ok', lastAccuracyPercent: 83, lastLevel: 2 })],
})
const ANA = buildStudent()

// `progress` decide qué responde /progress; los cursos siempre cargan.
let progress

function respondStudents(students) {
  progress = (courseId) => Promise.resolve({ data: { courseId, students } })
}

const mountCourse = () => mountAt('/docente/cursos/1', 'curso', CourseProgressView)

beforeEach(() => {
  sessionStorage.clear()
  vi.resetAllMocks()
  respondStudents([ANA, LUIS])
  api.get.mockImplementation((url) => {
    if (url === '/courses/mine') return Promise.resolve({ data: { courses: COURSES } })
    return progress(Number(url.match(/^\/courses\/(\d+)\/progress$/)[1]))
  })
})

describe('CourseProgressView', () => {
  it('muestra el curso y pide el progreso de ese curso', async () => {
    const { wrapper } = await mountCourse()

    expect(api.get).toHaveBeenCalledWith('/courses/1/progress')
    expect(wrapper.find('h1').text()).toBe('3ro de Secundaria A')
  })

  it('pone primero a quienes necesitan refuerzo, aunque lleguen en otro orden', async () => {
    respondStudents([LUIS, ANA])
    const { wrapper } = await mountCourse()

    const sections = wrapper.findAll('section')
    expect(sections.map((section) => section.find('h2').text())).toEqual([
      'Necesitan refuerzo (1)',
      'Los demás estudiantes (1)',
    ])
    expect(sections[0].text()).toContain('Ana Q.')
    expect(sections[1].text()).toContain('Luis M.')
  })

  it('dice con palabras en qué temas necesita refuerzo, no solo con color', async () => {
    const topics = [buildTopic(), buildTopic({ topicId: 2, topicName: 'Ecuaciones lineales' })]
    respondStudents([buildStudent({ topics }), LUIS])
    const { wrapper } = await mountCourse()

    expect(buttonWithText(wrapper, 'Ana Q.').text()).toContain(
      'Necesita refuerzo en Fracciones y Ecuaciones lineales',
    )
    expect(buttonWithText(wrapper, 'Luis M.').text()).not.toContain('Necesita refuerzo')
  })

  it('muestra el porcentaje y el nivel por tema, y "Sin práctica" si no practicó', async () => {
    const { wrapper } = await mountCourse()

    const ana = buttonWithText(wrapper, 'Ana Q.').text()
    expect(ana).toContain('Fracciones: 33 % · Nivel Básico · Necesita refuerzo')
    expect(ana).toContain('Ecuaciones lineales: Sin práctica')
    expect(buttonWithText(wrapper, 'Luis M.').text()).toContain(
      'Fracciones: 83 % · Nivel Intermedio · Va bien',
    )
  })

  it('un estudiante que nunca practicó no aparece como que necesita refuerzo', async () => {
    const topics = [buildNoPracticeTopic()]
    respondStudents([buildStudent({ needsReinforcement: false, topics })])
    const { wrapper } = await mountCourse()

    expect(wrapper.text()).toContain('Sin práctica')
    expect(wrapper.text()).not.toContain('Necesitan refuerzo')
  })

  it('al tocar un estudiante abre sus prácticas', async () => {
    const { wrapper, router } = await mountCourse()

    await buttonWithText(wrapper, 'Ana Q.').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.fullPath).toBe('/docente/cursos/1/estudiantes/3')
  })

  it('el botón "Crear cuenta de estudiante" abre el formulario de ese curso', async () => {
    const { wrapper, router } = await mountCourse()

    await buttonWithText(wrapper, 'Crear cuenta de estudiante').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.fullPath).toBe('/docente/cursos/1/estudiantes/nuevo')
  })

  it('si el curso no carga, no ofrece crear cuentas', async () => {
    progress = () => Promise.reject(httpError(403))
    const { wrapper } = await mountCourse()

    expect(buttonWithText(wrapper, 'Crear cuenta de estudiante')).toBeUndefined()
  })

  it('un curso sin estudiantes lo dice con palabras', async () => {
    respondStudents([])
    const { wrapper } = await mountCourse()

    expect(wrapper.text()).toContain('Este curso todavía no tiene estudiantes.')
  })

  it.each([
    [403, 'No tienes permiso para ver esta información.'],
    [404, 'No encontramos esta información.'],
  ])('un %i muestra un mensaje claro, no cierra la sesión y deja volver', async (status, message) => {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'token.de.prueba')
    progress = () => Promise.reject(httpError(status))
    const { wrapper, router } = await mountCourse()

    expect(wrapper.find('[role="alert"]').text()).toBe(message)
    expect(wrapper.text()).not.toContain('SQLITE')
    expect(sessionStorage.getItem(TOKEN_STORAGE_KEY)).toBe('token.de.prueba')
    expect(router.currentRoute.value.name).toBe('curso')

    await buttonWithText(wrapper, 'Volver a mis cursos').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('docente')
  })

  it('si se abre otro curso antes de que responda el primero, se ignora la respuesta vieja', async () => {
    let answerFirst
    progress = (courseId) =>
      courseId === 1
        ? new Promise((resolve) => {
            answerFirst = () => resolve({ data: { courseId, students: [ANA] } })
          })
        : Promise.resolve({ data: { courseId, students: [LUIS] } })
    const { wrapper, router } = await mountCourse()

    await router.push('/docente/cursos/5')
    await flushPromises()
    answerFirst()
    await flushPromises()

    expect(wrapper.find('h1').text()).toBe('5to de Secundaria C')
    expect(wrapper.text()).toContain('Luis M.')
    expect(wrapper.text()).not.toContain('Ana Q.')
  })

  it('muestra un nombre con HTML como texto (R-11) y nada más que el nombre (R-10)', async () => {
    const displayName = '<img src=x onerror=alert(1)>'
    respondStudents([buildStudent({ displayName, username: 'usuario.oculto' })])
    const { wrapper } = await mountCourse()

    expect(wrapper.text()).toContain(displayName)
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.html()).not.toContain('usuario.oculto')
  })
})
