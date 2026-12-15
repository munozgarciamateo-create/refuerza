import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'

vi.mock('../src/services/api.js', () => ({
  default: { get: vi.fn(), post: vi.fn() },
  setUnauthorizedHandler: vi.fn(),
}))

import api from '../src/services/api.js'
import PracticeView from '../src/views/PracticeView.vue'
import {
  SESSION_ID,
  buildQuestion,
  buildSession,
  buttonWithText,
  httpError,
} from './helpers/practice.js'

const Vacia = { template: '<div />' }
const EXPLANATION = '1/2 es igual a 2/4. Suma: 2/4 + 1/4 = 3/4.'
const RETRY_NOTE = 'Ahora intenta uno parecido para comprobar que entendiste.'

const COMPLETED = buildSession({
  status: 'completed',
  answeredCount: 5,
  correctCount: 5,
  total: 5,
  finalLevel: 2,
})

// Servidor falso: cada prueba cambia `server.session` y `server.question`.
let server

function fakeGet(url) {
  if (url.endsWith('/next')) {
    return server.question
      ? Promise.resolve({ data: { question: server.question } })
      : Promise.reject(httpError(409, { error: 'Esta práctica ya terminó' }))
  }
  return Promise.resolve({ data: { session: server.session } })
}

function answerWith({ isCorrect, session = buildSession({ answeredCount: 2 }) }) {
  api.post.mockResolvedValueOnce({
    data: { isCorrect, correctOption: 1, explanation: EXPLANATION, session },
  })
}

async function mountPractice() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/practica/:id', name: 'practica', component: PracticeView, props: true },
      { path: '/temas', name: 'temas', component: Vacia },
    ],
  })
  router.push(`/practica/${SESSION_ID}`)
  await router.isReady()
  const wrapper = mount({ template: '<RouterView />' }, { global: { plugins: [router] } })
  await flushPromises()
  return { wrapper, router }
}

async function click(wrapper, text) {
  await buttonWithText(wrapper, text).trigger('click')
  await flushPromises()
}

async function answer(wrapper, optionText) {
  await click(wrapper, optionText)
  await click(wrapper, 'Responder')
}

beforeEach(() => {
  vi.resetAllMocks()
  server = { session: buildSession(), question: buildQuestion() }
  api.get.mockImplementation(fakeGet)
})

describe('PracticeView: pregunta (pantalla 3)', () => {
  it('muestra tema, número, nivel con palabras, progreso, enunciado y 4 opciones', async () => {
    const { wrapper } = await mountPractice()

    expect(wrapper.text()).toContain('Fracciones')
    expect(wrapper.text()).toContain('Pregunta 2 de 6 · Nivel Intermedio')
    expect(wrapper.find('progress').attributes()).toMatchObject({ value: '2', max: '6' })
    expect(wrapper.find('h1').text()).toBe('¿Cuánto es 1/2 + 1/4?')
    expect(wrapper.findAll('[aria-pressed]').map((option) => option.text())).toEqual([
      'A) 2/6',
      'B) 3/4',
      'C) 2/4',
      'D) 1/8',
    ])
  })

  it('usa el total real de la sesión, aunque sea menor a 6', async () => {
    server.session = buildSession({ currentLevel: 3 })
    server.question = buildQuestion({ number: 5, total: 5, level: 3 })
    const { wrapper } = await mountPractice()

    expect(wrapper.text()).toContain('Pregunta 5 de 5 · Nivel Avanzado')
  })

  it('muestra el nivel del estudiante aunque la pregunta sea de otro nivel (RN-05)', async () => {
    server.session = buildSession({ currentLevel: 3 })
    server.question = buildQuestion({ level: 1 })
    const { wrapper } = await mountPractice()

    expect(wrapper.text()).toContain('Nivel Avanzado')
    expect(wrapper.text()).not.toContain('Nivel Básico')
  })

  it('no se puede responder sin elegir una opción', async () => {
    const { wrapper } = await mountPractice()
    const submit = buttonWithText(wrapper, 'Responder')

    expect(submit.attributes('disabled')).toBeDefined()
    await submit.trigger('click')
    expect(api.post).not.toHaveBeenCalled()

    await click(wrapper, 'B) 3/4')

    expect(buttonWithText(wrapper, 'B) 3/4').attributes('aria-pressed')).toBe('true')
    expect(buttonWithText(wrapper, 'Responder').attributes('disabled')).toBeUndefined()
  })

  it('envía la opción elegida y no permite un doble envío', async () => {
    api.post.mockReturnValue(new Promise(() => {}))
    const { wrapper } = await mountPractice()

    await answer(wrapper, 'A) 2/6')
    await wrapper.find('.boton-primario').trigger('click')

    expect(api.post).toHaveBeenCalledTimes(1)
    expect(api.post).toHaveBeenCalledWith(`/practice-sessions/${SESSION_ID}/answers`, {
      exerciseId: 17,
      chosenOption: 0,
    })
  })

  it('antes de responder no se ve la explicación ni la respuesta correcta', async () => {
    const { wrapper } = await mountPractice()

    expect(wrapper.text()).not.toContain('Por qué:')
    expect(wrapper.text()).not.toContain('Respuesta correcta')
  })

  it('al recargar retoma la misma pregunta pendiente', async () => {
    const first = await mountPractice()
    first.wrapper.unmount()

    const { wrapper } = await mountPractice()

    expect(api.get).toHaveBeenLastCalledWith(`/practice-sessions/${SESSION_ID}/next`)
    expect(wrapper.text()).toContain('Pregunta 2 de 6')
    expect(wrapper.find('h1').text()).toBe('¿Cuánto es 1/2 + 1/4?')
    expect(api.post).not.toHaveBeenCalled()
  })

  it('el enunciado y las opciones se muestran como texto, no como HTML (R-11)', async () => {
    const attack = '<img src=x onerror=alert(1)>'
    server.question = buildQuestion({ statement: attack, options: [attack, 'b', 'c', 'd'] })
    const { wrapper } = await mountPractice()

    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('h1').text()).toBe(attack)
  })
})

describe('PracticeView: resultado (pantalla 4)', () => {
  it('respuesta correcta: lo dice, explica por qué y no agrega la nota', async () => {
    answerWith({ isCorrect: true })
    const { wrapper } = await mountPractice()

    await answer(wrapper, 'B) 3/4')

    expect(wrapper.text()).toContain('✓ ¡Correcto!')
    expect(wrapper.text()).toContain('Respuesta correcta: B) 3/4')
    expect(wrapper.text()).toContain('Por qué:')
    expect(wrapper.text()).toContain(EXPLANATION)
    expect(wrapper.text()).not.toContain(RETRY_NOTE)
  })

  it('respuesta incorrecta: muestra la correcta, la explicación y la nota', async () => {
    answerWith({ isCorrect: false })
    const { wrapper } = await mountPractice()

    await answer(wrapper, 'A) 2/6')

    expect(wrapper.text()).toContain('✗ No es correcta')
    expect(wrapper.text()).toContain('Respuesta correcta: B) 3/4')
    expect(wrapper.text()).toContain(EXPLANATION)
    expect(wrapper.text()).toContain(RETRY_NOTE)
  })

  it('"Siguiente pregunta" trae otra, sin ninguna opción elegida', async () => {
    answerWith({ isCorrect: true })
    const { wrapper } = await mountPractice()
    await answer(wrapper, 'B) 3/4')

    server.question = buildQuestion({ exerciseId: 18, number: 3, statement: '¿Cuánto es 1/3 + 1/3?' })
    await click(wrapper, 'Siguiente pregunta')

    expect(wrapper.text()).toContain('Pregunta 3 de 6')
    expect(wrapper.find('h1').text()).toBe('¿Cuánto es 1/3 + 1/3?')
    expect(wrapper.find('[aria-pressed="true"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Por qué:')
  })
})

describe('PracticeView: cambio de nivel (HU-04, RN-07)', () => {
  const UP = '¡Subiste al nivel Avanzado!'
  const DOWN = 'Ahora practicarás en el nivel Básico para afianzar.'

  it('al subir lo avisa y la pregunta siguiente muestra el nivel nuevo', async () => {
    answerWith({ isCorrect: true, session: buildSession({ currentLevel: 3 }) })
    const { wrapper } = await mountPractice()
    await answer(wrapper, 'B) 3/4')

    expect(wrapper.text()).toContain(UP)

    server.question = buildQuestion({ exerciseId: 18, number: 3, level: 3 })
    await click(wrapper, 'Siguiente pregunta')

    expect(wrapper.text()).toContain('Pregunta 3 de 6 · Nivel Avanzado')
    expect(wrapper.text()).not.toContain(UP)
  })

  it('al bajar lo avisa con un mensaje amable', async () => {
    answerWith({ isCorrect: false, session: buildSession({ currentLevel: 1 }) })
    const { wrapper } = await mountPractice()
    await answer(wrapper, 'A) 2/6')

    expect(wrapper.text()).toContain(DOWN)
  })

  it('si el nivel no cambia, no hay aviso', async () => {
    answerWith({ isCorrect: true })
    const { wrapper } = await mountPractice()
    await answer(wrapper, 'B) 3/4')

    expect(wrapper.text()).toContain('✓ ¡Correcto!')
    expect(wrapper.text()).not.toContain('nivel')
  })

  it('también avisa si cambia con la última respuesta', async () => {
    answerWith({
      isCorrect: true,
      session: { ...COMPLETED, currentLevel: 3, finalLevel: 3 },
    })
    const { wrapper } = await mountPractice()
    await answer(wrapper, 'B) 3/4')

    expect(wrapper.text()).toContain(UP)
    await click(wrapper, 'Ver resumen')
    expect(wrapper.text()).toContain('Nivel alcanzado: Avanzado')
  })
})

describe('PracticeView: resumen (pantalla 5)', () => {
  it('después de la última respuesta muestra el resumen con el total real (5 de 5)', async () => {
    server.question = buildQuestion({ number: 5, total: 5 })
    answerWith({ isCorrect: true, session: COMPLETED })
    const { wrapper } = await mountPractice()
    await answer(wrapper, 'B) 3/4')

    expect(wrapper.text()).toContain('✓ ¡Correcto!')
    expect(buttonWithText(wrapper, 'Siguiente pregunta')).toBeUndefined()
    await click(wrapper, 'Ver resumen')

    expect(wrapper.text()).toContain('Terminaste')
    expect(wrapper.text()).toContain('5 de 5 correctas')
    expect(wrapper.text()).toContain('100 %')
    expect(wrapper.text()).toContain('Nivel alcanzado: Intermedio')
    expect(wrapper.text()).not.toContain('Te costó')
  })

  it('al recargar una práctica terminada muestra el resumen sin pedir otra pregunta', async () => {
    server.session = buildSession({
      status: 'completed', answeredCount: 6, correctCount: 4, finalLevel: 1,
    })
    const { wrapper } = await mountPractice()

    expect(wrapper.text()).toContain('4 de 6 correctas')
    expect(wrapper.text()).toContain('67 %')
    expect(wrapper.text()).toContain('Nivel alcanzado: Básico')
    expect(api.get).not.toHaveBeenCalledWith(`/practice-sessions/${SESSION_ID}/next`)
  })

  it('si terminó sin respuestas no inventa un porcentaje', async () => {
    server.session = buildSession({
      status: 'completed', answeredCount: 0, correctCount: 0, finalLevel: 1,
    })
    const { wrapper } = await mountPractice()

    expect(wrapper.text()).toContain('No respondiste preguntas')
    expect(wrapper.text()).not.toContain('%')
  })

  it('"Seguir practicando" abre una sesión nueva del mismo tema', async () => {
    server.session = COMPLETED
    api.post.mockResolvedValue({ data: { session: buildSession({ id: 10 }) } })
    const { wrapper, router } = await mountPractice()

    server.session = buildSession({ id: 10, answeredCount: 0 })
    server.question = buildQuestion({ number: 1 })
    await click(wrapper, 'Seguir practicando')

    expect(api.post).toHaveBeenCalledWith('/practice-sessions', { topicId: 1 })
    expect(router.currentRoute.value.fullPath).toBe('/practica/10')
    expect(wrapper.text()).toContain('Pregunta 1 de 6')
    expect(wrapper.text()).not.toContain('Terminaste')
  })

  it('si "Seguir practicando" falla, mantiene el resumen y muestra el error', async () => {
    server.session = COMPLETED
    api.post.mockRejectedValue(new Error('Network Error'))
    const { wrapper } = await mountPractice()

    await click(wrapper, 'Seguir practicando')

    expect(wrapper.text()).toContain('5 de 5 correctas')
    expect(wrapper.find('[role="alert"]').text()).toContain('No pudimos conectarnos')
  })

  it('"Volver a temas" lleva a la lista', async () => {
    server.session = COMPLETED
    const { wrapper, router } = await mountPractice()

    await click(wrapper, 'Volver a temas')

    expect(router.currentRoute.value.name).toBe('temas')
  })
})

describe('PracticeView: conflictos y errores', () => {
  it('un 409 al pedir la pregunta (práctica terminada) lleva al resumen', async () => {
    server.question = null
    api.get
      .mockImplementationOnce(fakeGet)
      .mockImplementationOnce((url) => {
        server.session = COMPLETED
        return fakeGet(url)
      })
    const { wrapper } = await mountPractice()

    expect(wrapper.text()).toContain('5 de 5 correctas')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it('un 409 al responder una práctica terminada lleva al resumen', async () => {
    api.post.mockRejectedValue(httpError(409, { error: 'Esta práctica ya terminó' }))
    const { wrapper } = await mountPractice()

    server.session = COMPLETED
    await answer(wrapper, 'B) 3/4')

    expect(wrapper.text()).toContain('5 de 5 correctas')
  })

  it('un 409 por pregunta ya respondida muestra la pregunta vigente', async () => {
    api.post.mockRejectedValue(httpError(409))
    const { wrapper } = await mountPractice()

    server.question = buildQuestion({ exerciseId: 18, number: 3 })
    await answer(wrapper, 'B) 3/4')

    expect(wrapper.text()).toContain('Pregunta 3 de 6')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it('un 409 que no se resuelve muestra un error y no entra en un ciclo', async () => {
    server.question = null
    const { wrapper } = await mountPractice()

    expect(wrapper.find('[role="alert"]').text()).toBe('Algo salió mal. Intenta de nuevo.')
    expect(api.get.mock.calls.length).toBeLessThanOrEqual(4)
  })

  it('si se corta internet al responder, conserva la opción elegida para reintentar', async () => {
    api.post.mockRejectedValueOnce(new Error('Network Error'))
    const { wrapper } = await mountPractice()
    await answer(wrapper, 'B) 3/4')

    expect(wrapper.find('[role="alert"]').text()).toContain('No pudimos conectarnos')
    expect(buttonWithText(wrapper, 'B) 3/4').attributes('aria-pressed')).toBe('true')

    answerWith({ isCorrect: true })
    await click(wrapper, 'Responder')

    expect(wrapper.text()).toContain('✓ ¡Correcto!')
  })

  it('un 500 muestra un mensaje simple, sin detalles técnicos, y se puede reintentar', async () => {
    api.get.mockRejectedValueOnce(httpError(500))
    const { wrapper } = await mountPractice()

    expect(wrapper.find('[role="alert"]').text()).toBe('Algo salió mal. Intenta de nuevo.')
    expect(wrapper.text()).not.toContain('SQLITE')

    await click(wrapper, 'Reintentar')

    expect(wrapper.text()).toContain('Pregunta 2 de 6')
  })

  it.each([403, 404])('un %i dice que no se encontró la práctica y deja volver a temas', async (status) => {
    api.get.mockRejectedValue(httpError(status))
    const { wrapper, router } = await mountPractice()

    expect(wrapper.find('[role="alert"]').text()).toBe('No encontramos esta práctica.')
    await click(wrapper, 'Volver a temas')

    expect(router.currentRoute.value.name).toBe('temas')
  })
})
