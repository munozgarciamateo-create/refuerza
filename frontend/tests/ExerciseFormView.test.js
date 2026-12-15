import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

vi.mock('../src/services/api.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
  setUnauthorizedHandler: vi.fn(),
}))

import api from '../src/services/api.js'
import ExerciseFormView from '../src/views/ExerciseFormView.vue'
import { mountAt } from './helpers/courses.js'
import { buildExercise, HTML_TEXT, mockExerciseApi } from './helpers/exercises.js'
import { buttonWithText, httpError } from './helpers/practice.js'

const { topicId, level, statement, options, correctOption, explanation } = buildExercise()
const PAYLOAD = { topicId, level, statement, options, correctOption, explanation }
const VALUES = {
  topicId,
  level,
  statement: ` ${statement} `,
  'option-0': options[0],
  'option-1': options[1],
  'option-2': options[2],
  'option-3': options[3],
  correctOption,
  explanation,
}

const mountNew = () => mountAt('/docente/ejercicios/nuevo', 'nuevo-ejercicio', ExerciseFormView)
const mountEdit = () =>
  mountAt('/docente/ejercicios/17/editar', 'editar-ejercicio', ExerciseFormView)

async function fillAndSubmit(wrapper, values = VALUES) {
  for (const [id, value] of Object.entries(values)) await wrapper.find(`#${id}`).setValue(value)
  await wrapper.find('form').trigger('submit')
  await flushPromises()
}

beforeEach(() => {
  vi.resetAllMocks()
  mockExerciseApi(api, [buildExercise()])
  api.post.mockResolvedValue({ data: { exercise: buildExercise() } })
  api.patch.mockResolvedValue({ data: { exercise: buildExercise() } })
})

describe('ExerciseFormView: crear (HU-05)', () => {
  it('guarda el ejercicio sin publicar y vuelve a la lista', async () => {
    const { wrapper, router } = await mountNew()
    await fillAndSubmit(wrapper)

    expect(api.post).toHaveBeenCalledExactlyOnceWith('/exercises', PAYLOAD)
    expect(router.currentRoute.value.fullPath).toBe('/docente/ejercicios')
  })

  it('ofrece todos los temas y los niveles con palabras', async () => {
    const { wrapper } = await mountNew()
    expect(wrapper.find('#topicId').text()).toContain('Células')
    expect(wrapper.findAll('#level option').map((option) => option.text())).toEqual([
      'Básico',
      'Intermedio',
      'Avanzado',
    ])
  })

  it.each([
    ['statement', 'corto', 'statement'],
    ['explanation', 'corta', 'explanation'],
    ['option-3', '', 'options'],
    ['option-3', options[0], 'options'],
  ])('%s = "%s" no se envía y explica el problema', async (id, value, field) => {
    const { wrapper } = await mountNew()
    await fillAndSubmit(wrapper, { ...VALUES, [id]: value })

    expect(api.post).not.toHaveBeenCalled()
    expect(wrapper.findAll('.error-campo').map((error) => error.attributes('id'))).toEqual([
      `${field}-error`,
    ])
    expect(wrapper.find(`[aria-describedby~="${field}-error"]`).exists()).toBe(true)
  })

  it('el formulario vacío marca todo lo que falta', async () => {
    const { wrapper } = await mountNew()
    await fillAndSubmit(wrapper, {})
    expect(wrapper.findAll('.error-campo')).toHaveLength(5)
  })

  it('muestra cuántos caracteres lleva la explicación', async () => {
    const { wrapper } = await mountNew()
    await wrapper.find('#explanation').setValue('x'.repeat(30))
    expect(wrapper.find('#explanation-help').text()).toContain('30 de 120')
  })

  it.each([
    [400, 'Revisa los datos e intenta de nuevo.'],
    [500, 'Algo salió mal. Intenta de nuevo.'],
  ])('un %i muestra un mensaje claro y conserva lo escrito', async (status, message) => {
    api.post.mockRejectedValue(httpError(status))
    const { wrapper } = await mountNew()
    await fillAndSubmit(wrapper)

    expect(wrapper.find('[role="alert"]').text()).toBe(message)
    expect(wrapper.find('#explanation').element.value).toBe(explanation)
  })

  it('un doble envío crea un solo ejercicio', async () => {
    api.post.mockReturnValue(new Promise(() => {}))
    const { wrapper } = await mountNew()
    await fillAndSubmit(wrapper)
    await wrapper.find('form').trigger('submit')
    expect(api.post).toHaveBeenCalledTimes(1)
  })

  it('después de guardar no se puede reenviar mientras cambia la pantalla', async () => {
    const { wrapper, router } = await mountNew()
    router.beforeEach(() => new Promise(() => {}))
    await fillAndSubmit(wrapper)
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(api.post).toHaveBeenCalledTimes(1)
    expect(wrapper.find('button[type="submit"]').element.disabled).toBe(true)
  })

  it('después de un error se puede volver a intentar', async () => {
    api.post.mockRejectedValueOnce(httpError(500))
    const { wrapper, router } = await mountNew()
    await fillAndSubmit(wrapper)
    await fillAndSubmit(wrapper, {})
    expect(api.post).toHaveBeenCalledTimes(2)
    expect(router.currentRoute.value.fullPath).toBe('/docente/ejercicios')
  })

  it('avisa que no se escriban datos de estudiantes (RN-10)', async () => {
    const { wrapper } = await mountNew()
    expect(wrapper.find('#statement-help').text()).toContain(
      'No escribas nombres ni datos de estudiantes',
    )
  })

  it('una opción con HTML se ve como texto al elegir la correcta (R-11)', async () => {
    const { wrapper } = await mountNew()
    await wrapper.find('#option-0').setValue(HTML_TEXT)
    expect(wrapper.find('#correctOption').text()).toContain(HTML_TEXT)
    expect(wrapper.find('img').exists()).toBe(false)
  })
})

describe('ExerciseFormView: editar', () => {
  it('carga el borrador y guarda los cambios', async () => {
    const { wrapper, router } = await mountEdit()
    expect(api.get).toHaveBeenCalledWith('/exercises/17')
    expect(wrapper.find('#statement').element.value).toBe(statement)
    expect(wrapper.find('#option-3').element.value).toBe(options[3])

    await fillAndSubmit(wrapper, { level: 3 })
    expect(api.patch).toHaveBeenCalledExactlyOnceWith('/exercises/17', { ...PAYLOAD, level: 3 })
    expect(router.currentRoute.value.fullPath).toBe('/docente/ejercicios')
  })

  it('un ejercicio publicado no se puede editar (RN-03)', async () => {
    mockExerciseApi(api, [buildExercise({ status: 'published' })])
    const { wrapper } = await mountEdit()
    expect(wrapper.find('form').exists()).toBe(false)
    expect(wrapper.text()).toContain('Solo se puede editar un ejercicio sin publicar.')
  })

  it('un ejercicio ajeno (403) muestra un mensaje claro y deja volver', async () => {
    api.get.mockRejectedValue(httpError(403))
    const { wrapper, router } = await mountEdit()
    expect(wrapper.find('[role="alert"]').text()).toBe('No tienes permiso para ver esta información.')
    await buttonWithText(wrapper, 'Volver a mis ejercicios').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/docente/ejercicios')
  })
})
