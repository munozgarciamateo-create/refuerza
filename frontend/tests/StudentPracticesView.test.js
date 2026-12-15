import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

vi.mock('../src/services/api.js', () => ({
  default: { get: vi.fn(), post: vi.fn() },
  setUnauthorizedHandler: vi.fn(),
}))

import api from '../src/services/api.js'
import { TOKEN_STORAGE_KEY } from '../src/utils/constants.js'
import StudentPracticesView from '../src/views/StudentPracticesView.vue'
import { buildPractice, mountAt } from './helpers/courses.js'
import { buttonWithText, httpError } from './helpers/practice.js'

const PATH = '/docente/cursos/1/estudiantes/3'
const mountStudent = () => mountAt(PATH, 'estudiante', StudentPracticesView)

function respondSessions(sessions, student = { id: 3, displayName: 'Ana Q.' }) {
  api.get.mockImplementation((url) =>
    url.endsWith('/observations')
      ? Promise.resolve({ data: { observations: [] } })
      : Promise.resolve({ data: { student, sessions } }),
  )
}

beforeEach(() => {
  sessionStorage.clear()
  vi.resetAllMocks()
  respondSessions([buildPractice()])
})

describe('StudentPracticesView', () => {
  it('muestra tema, aciertos, porcentaje, nivel y fecha de cada práctica', async () => {
    const { wrapper } = await mountStudent()

    expect(api.get).toHaveBeenCalledWith('/courses/1/students/3/practice-sessions')
    expect(wrapper.find('h1').text()).toBe('Prácticas de Ana Q.')
    const item = wrapper.find('li').text()
    expect(item).toContain('Fracciones')
    expect(item).toContain('2 de 6 correctas · 33 %')
    expect(item).toContain('Nivel Básico')
    expect(item).toContain('Necesita refuerzo')
    expect(item).toContain('Terminada el 10/12/2026')
  })

  it('conserva el orden de la API: la más reciente primero', async () => {
    respondSessions([
      buildPractice({ id: 11, topicName: 'Ecuaciones lineales' }),
      buildPractice({ id: 9 }),
    ])
    const { wrapper } = await mountStudent()

    expect(wrapper.findAll('.practicas h2').map((title) => title.text())).toEqual([
      'Ecuaciones lineales',
      'Fracciones',
    ])
  })

  it('una práctica en curso y sin respuestas no muestra nivel ni porcentaje', async () => {
    respondSessions([
      buildPractice({
        status: 'in_progress',
        answeredCount: 0,
        correctCount: 0,
        accuracyPercent: null,
        finalLevel: null,
        needsReinforcement: null,
        completedAt: null,
      }),
    ])
    const { wrapper } = await mountStudent()

    const item = wrapper.find('li').text()
    expect(item).toContain('Sin respuestas')
    expect(item).toContain('En curso: 0 de 6 respondidas')
    expect(item).toContain('Empezada el 10/12/2026')
    expect(item).not.toMatch(/Nivel|%|null|undefined|refuerzo/)
  })

  it('si todavía no practicó, lo dice con palabras', async () => {
    respondSessions([])
    const { wrapper } = await mountStudent()

    expect(wrapper.text()).toContain('Todavía no practicó.')
  })

  it('muestra las observaciones del estudiante debajo de sus prácticas (HU-08)', async () => {
    const { wrapper } = await mountStudent()

    expect(api.get).toHaveBeenCalledWith('/courses/1/students/3/observations')
    expect(wrapper.text()).toContain('Observaciones privadas')
  })

  it('si fallan las observaciones, las prácticas se siguen viendo', async () => {
    const practices = { student: { id: 3, displayName: 'Ana Q.' }, sessions: [buildPractice()] }
    api.get.mockImplementation((url) =>
      url.endsWith('/observations')
        ? Promise.reject(httpError(500))
        : Promise.resolve({ data: practices }),
    )
    const { wrapper } = await mountStudent()

    expect(wrapper.find('.practicas').text()).toContain('Fracciones')
    expect(wrapper.find('[role="alert"]').text()).toBe('Algo salió mal. Intenta de nuevo.')
  })

  it('un 403 muestra un mensaje claro, no cierra la sesión y deja volver al curso', async () => {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'token.de.prueba')
    api.get.mockRejectedValue(httpError(403))
    const { wrapper, router } = await mountStudent()

    expect(wrapper.find('[role="alert"]').text()).toBe(
      'No tienes permiso para ver esta información.',
    )
    expect(sessionStorage.getItem(TOKEN_STORAGE_KEY)).toBe('token.de.prueba')

    await buttonWithText(wrapper, 'Volver al curso').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/docente/cursos/1')
  })

  it('muestra un nombre con HTML como texto (R-11)', async () => {
    const displayName = '<img src=x onerror=alert(1)>'
    respondSessions([], { id: 3, displayName })
    const { wrapper } = await mountStudent()

    expect(wrapper.find('h1').text()).toContain(displayName)
    expect(wrapper.find('img').exists()).toBe(false)
  })
})

describe('StudentPracticesView: reiniciar la contraseña (HU-09)', () => {
  const TEMPORARY = 'k7mpq2xwza'
  const RESET_URL = '/courses/1/students/3/password-reset'

  async function askReset(wrapper) {
    await buttonWithText(wrapper, 'Reiniciar la contraseña').trigger('click')
  }

  async function confirmReset(wrapper) {
    await buttonWithText(wrapper, 'Sí, reiniciar').trigger('click')
    await flushPromises()
  }

  beforeEach(() => {
    api.post.mockResolvedValue({ data: { temporaryPassword: TEMPORARY } })
  })

  it('pide confirmar antes de reiniciar, y cancelar no cambia nada', async () => {
    const { wrapper } = await mountStudent()
    await askReset(wrapper)

    expect(wrapper.text()).toContain('La contraseña anterior dejará de funcionar')
    expect(api.post).not.toHaveBeenCalled()

    await buttonWithText(wrapper, 'Cancelar').trigger('click')
    expect(api.post).not.toHaveBeenCalled()
    expect(buttonWithText(wrapper, 'Reiniciar la contraseña')).toBeDefined()
  })

  it('muestra la contraseña temporal una sola vez y no la guarda', async () => {
    const { wrapper, router } = await mountStudent()
    await askReset(wrapper)
    await confirmReset(wrapper)

    expect(api.post).toHaveBeenCalledExactlyOnceWith(RESET_URL)
    expect(wrapper.text()).toContain(TEMPORARY)
    expect(wrapper.text()).toContain('no se volverá a mostrar')
    expect(JSON.stringify({ ...sessionStorage, ...localStorage })).not.toContain(TEMPORARY)
    expect(router.currentRoute.value.fullPath).toBe(PATH)

    await buttonWithText(wrapper, 'Ya la anoté').trigger('click')
    expect(wrapper.html()).not.toContain(TEMPORARY)
  })

  it('un doble toque envía un solo reinicio', async () => {
    api.post.mockReturnValue(new Promise(() => {}))
    const { wrapper } = await mountStudent()
    await askReset(wrapper)
    const button = buttonWithText(wrapper, 'Sí, reiniciar')
    button.element.click()
    button.element.click()
    await flushPromises()

    expect(api.post).toHaveBeenCalledTimes(1)
  })

  it('al pasar a otro estudiante no queda la contraseña del anterior', async () => {
    const { wrapper, router } = await mountStudent()
    await askReset(wrapper)
    await confirmReset(wrapper)

    respondSessions([], { id: 4, displayName: 'Luis M.' })
    await router.push('/docente/cursos/1/estudiantes/4')
    await flushPromises()

    expect(wrapper.text()).toContain('Luis M.')
    expect(wrapper.html()).not.toContain(TEMPORARY)
  })

  it.each([
    [429, 'Hiciste demasiados reinicios. Espera unos minutos.'],
    [403, 'No tienes permiso para hacer esto.'],
    [500, 'Algo salió mal. Intenta de nuevo.'],
  ])('un %i muestra un mensaje claro, sin detalles técnicos', async (status, message) => {
    api.post.mockRejectedValue(httpError(status))
    const { wrapper } = await mountStudent()
    await askReset(wrapper)
    await confirmReset(wrapper)

    expect(wrapper.find('[role="alert"]').text()).toBe(message)
    expect(wrapper.text()).not.toContain('SQLITE')
  })

  it('si el estudiante no carga, no ofrece reiniciar', async () => {
    api.get.mockRejectedValue(httpError(403))
    const { wrapper } = await mountStudent()

    expect(buttonWithText(wrapper, 'Reiniciar la contraseña')).toBeUndefined()
  })
})
