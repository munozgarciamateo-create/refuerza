import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

vi.mock('../src/services/api.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
  setUnauthorizedHandler: vi.fn(),
}))

import api from '../src/services/api.js'
import ExercisesView from '../src/views/ExercisesView.vue'
import { mountAt } from './helpers/courses.js'
import { buildExercise, HTML_TEXT, mockExerciseApi } from './helpers/exercises.js'
import { buttonWithText, httpError } from './helpers/practice.js'

const DRAFT = buildExercise()
const PUBLISHED = buildExercise({ id: 18, topicId: 4, statement: 'Enunciado publicado', status: 'published' })
const ARCHIVED = buildExercise({ id: 19, statement: 'Enunciado archivado', status: 'archived' })

const mountList = () => mountAt('/docente/ejercicios', 'ejercicios', ExercisesView)

async function click(wrapper, text) {
  await buttonWithText(wrapper, text).trigger('click')
  await flushPromises()
}

beforeEach(() => {
  vi.resetAllMocks()
  mockExerciseApi(api, [DRAFT, PUBLISHED, ARCHIVED])
})

describe('ExercisesView (HU-05)', () => {
  it('muestra cada ejercicio completo para revisarlo, con el nivel y el estado en palabras', async () => {
    const { wrapper } = await mountList()
    const card = wrapper.find('article')

    expect(wrapper.findAll('article')).toHaveLength(3)
    for (const text of ['Fracciones', 'Intermedio', 'Sin publicar', DRAFT.statement, 'A) 2/6', DRAFT.explanation]) {
      expect(card.text()).toContain(text)
    }
    expect(card.text()).toMatch(/B\) 3\/4\s*\(correcta\)/)
    expect(card.text().match(/\(correcta\)/g)).toHaveLength(1)
  })

  it('cada estado ofrece solo sus acciones (RN-03)', async () => {
    const { wrapper } = await mountList()
    const actions = wrapper
      .findAll('article')
      .map((card) => card.findAll('button').map((button) => button.text()))

    expect(actions).toEqual([['Publicar', 'Editar'], ['Archivar'], []])
  })

  it('publicar pide confirmación y después cambia el estado', async () => {
    api.patch.mockResolvedValue({ data: { exercise: { ...DRAFT, status: 'published' } } })
    mockExerciseApi(api, [DRAFT])
    const { wrapper } = await mountList()

    await click(wrapper, 'Publicar')
    expect(api.patch).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('no podrás editarlo')

    await click(wrapper, 'Sí, publicar')
    expect(api.patch).toHaveBeenCalledExactlyOnceWith('/exercises/17/publish')
    expect(wrapper.find('[role="status"]').text()).toBe('Ejercicio publicado.')
    expect(wrapper.find('article').text()).toContain('Archivar')
  })

  it('archivar avisa que el tema puede dejar de ofrecerse', async () => {
    api.patch.mockResolvedValue({ data: { exercise: { ...PUBLISHED, status: 'archived' } } })
    mockExerciseApi(api, [PUBLISHED])
    const { wrapper } = await mountList()

    await click(wrapper, 'Archivar')
    expect(wrapper.text()).toContain('menos de 5 ejercicios publicados')
    await click(wrapper, 'Sí, archivar')

    expect(api.patch).toHaveBeenCalledExactlyOnceWith('/exercises/18/archive')
    expect(wrapper.find('[role="status"]').text()).toBe('Ejercicio archivado.')
    expect(wrapper.find('article').findAll('button')).toHaveLength(0)
  })

  it('"Cancelar" no cambia nada y un doble clic envía una sola vez', async () => {
    api.patch.mockReturnValue(new Promise(() => {}))
    const { wrapper } = await mountList()
    await click(wrapper, 'Publicar')
    await click(wrapper, 'Cancelar')
    expect(api.patch).not.toHaveBeenCalled()

    await click(wrapper, 'Publicar')
    const confirm = buttonWithText(wrapper, 'Sí, publicar')
    confirm.element.click()
    confirm.element.click()
    await flushPromises()
    expect(api.patch).toHaveBeenCalledTimes(1)
  })

  it.each([
    [409, 'Este ejercicio ya cambió de estado. Vuelve a abrir la lista.'],
    [403, 'No tienes permiso para hacer esto.'],
    [500, 'Algo salió mal. Intenta de nuevo.'],
  ])('un %i al publicar se explica sin detalles técnicos', async (status, message) => {
    api.patch.mockRejectedValue(httpError(status))
    const { wrapper } = await mountList()
    await click(wrapper, 'Publicar')
    await click(wrapper, 'Sí, publicar')

    expect(wrapper.find('[role="alert"]').text()).toBe(message)
    expect(wrapper.find('article').text()).toContain('Sin publicar')
  })

  it('filtra por tema y por estado, y lo dice si no hay resultados', async () => {
    const { wrapper } = await mountList()
    const titles = () => wrapper.findAll('article h2').map((title) => title.text())

    await wrapper.find('#filtro-tema').setValue(4)
    expect(titles()).toEqual([PUBLISHED.statement])
    await wrapper.find('#filtro-estado').setValue('draft')
    expect(titles()).toEqual([])
    expect(wrapper.text()).toContain('Ningún ejercicio coincide con los filtros.')
    await wrapper.find('#filtro-tema').setValue('')
    expect(titles()).toEqual([DRAFT.statement])
  })

  it('sin ejercicios lo dice; si no carga, deja reintentar', async () => {
    api.get.mockRejectedValue(new Error('Network Error'))
    const { wrapper } = await mountList()
    expect(wrapper.find('[role="alert"]').text()).toContain('No pudimos conectarnos')

    mockExerciseApi(api, [])
    await click(wrapper, 'Reintentar')
    expect(wrapper.text()).toContain('Todavía no creaste ejercicios.')
  })

  it.each([
    ['Crear ejercicio', '/docente/ejercicios/nuevo'],
    ['Editar', '/docente/ejercicios/17/editar'],
    ['Volver a mis cursos', '/docente'],
  ])('"%s" lleva a %s', async (text, path) => {
    const { wrapper, router } = await mountList()
    await click(wrapper, text)
    expect(router.currentRoute.value.fullPath).toBe(path)
  })

  it('enunciado, opciones y explicación con HTML se ven como texto (R-11)', async () => {
    const options = [HTML_TEXT, 'b', 'c', 'd']
    mockExerciseApi(api, [buildExercise({ statement: HTML_TEXT, options, explanation: HTML_TEXT })])
    const { wrapper } = await mountList()

    expect(wrapper.find('article h2').text()).toBe(HTML_TEXT)
    expect(wrapper.find('article').text().split(HTML_TEXT)).toHaveLength(4)
    expect(wrapper.find('img').exists()).toBe(false)
  })
})

describe('ExercisesView: el foco no se pierde con el teclado (RNF-04)', () => {
  let wrapper

  async function mountAttached() {
    mockExerciseApi(api, [DRAFT])
    const mounted = await mountAt('/docente/ejercicios', 'ejercicios', ExercisesView, {
      attachTo: document.body,
    })
    wrapper = mounted.wrapper
  }

  const focusedText = () => document.activeElement.textContent.trim()

  afterEach(() => wrapper.unmount())

  it('al publicar pasa al mensaje, aunque el filtro oculte la tarjeta', async () => {
    api.patch.mockResolvedValue({ data: { exercise: { ...DRAFT, status: 'published' } } })
    await mountAttached()
    await wrapper.find('#filtro-estado').setValue('draft')
    await click(wrapper, 'Publicar')
    await click(wrapper, 'Sí, publicar')

    expect(wrapper.findAll('article')).toHaveLength(0)
    expect(focusedText()).toBe('Ejercicio publicado.')
  })

  it('al cancelar vuelve al botón "Publicar"', async () => {
    await mountAttached()
    await click(wrapper, 'Publicar')
    await click(wrapper, 'Cancelar')
    expect(focusedText()).toBe('Publicar')
  })

  it('si falla vuelve al botón "Publicar"', async () => {
    api.patch.mockRejectedValue(httpError(500))
    await mountAttached()
    await click(wrapper, 'Publicar')
    await click(wrapper, 'Sí, publicar')
    expect(focusedText()).toBe('Publicar')
  })
})
