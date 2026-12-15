import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

vi.mock('../src/services/api.js', () => ({
  default: { get: vi.fn(), post: vi.fn() },
  setUnauthorizedHandler: vi.fn(),
}))

import api from '../src/services/api.js'
import StudentObservations from '../src/components/StudentObservations.vue'
import { OBSERVATION_MAX_LENGTH } from '../src/utils/constants.js'
import { buttonWithText, httpError } from './helpers/practice.js'

const PATH = '/courses/1/students/3/observations'

function buildObservation(overrides = {}) {
  return {
    id: 7,
    text: 'Nota ficticia: participa más en grupo',
    createdAt: '2026-12-11T02:00:00.000Z',
    ...overrides,
  }
}

async function mountObservations(observations = []) {
  api.get.mockResolvedValue({ data: { observations } })
  const wrapper = mount(StudentObservations, { props: { courseId: '1', studentId: '3' } })
  await flushPromises()
  return wrapper
}

async function write(wrapper, text) {
  await wrapper.find('textarea').setValue(text)
  await wrapper.find('form').trigger('submit')
}

const textsOf = (wrapper) => wrapper.findAll('li').map((item) => item.text())

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  vi.resetAllMocks()
})

describe('StudentObservations (HU-08)', () => {
  it('muestra texto y fecha en hora de Bolivia, en el orden de la API', async () => {
    const wrapper = await mountObservations([
      buildObservation(),
      buildObservation({ id: 6, text: 'Nota ficticia anterior' }),
    ])

    expect(api.get).toHaveBeenCalledWith(PATH)
    const [first, second] = textsOf(wrapper)
    expect(first).toContain('Nota ficticia: participa más en grupo')
    expect(first).toContain('10/12/2026')
    expect(second).toContain('Nota ficticia anterior')
  })

  it('sin observaciones, lo dice con palabras', async () => {
    const wrapper = await mountObservations()
    expect(wrapper.text()).toContain('Todavía no hay observaciones.')
  })

  it('guarda sin espacios sobrantes, la pone primera, vacía el campo y avisa', async () => {
    const wrapper = await mountObservations([buildObservation({ id: 6, text: 'Nota anterior' })])
    api.post.mockResolvedValue({ data: { observation: buildObservation({ text: 'Nota nueva' }) } })
    await write(wrapper, '  Nota nueva ')
    await flushPromises()

    expect(api.post).toHaveBeenCalledWith(PATH, { text: 'Nota nueva' })
    expect(textsOf(wrapper)[0]).toContain('Nota nueva')
    expect(textsOf(wrapper)).toHaveLength(2)
    expect(wrapper.find('textarea').element.value).toBe('')
    expect(wrapper.find('[role="status"]').text()).toBe('Observación guardada.')
  })

  it('un texto vacío no se envía y explica qué falta', async () => {
    const wrapper = await mountObservations()
    await write(wrapper, '   ')

    expect(api.post).not.toHaveBeenCalled()
    expect(wrapper.find('[role="alert"]').text()).toBe('Escribe la observación antes de guardar.')
  })

  it('el campo tiene etiqueta y no deja pasar el largo máximo', async () => {
    const wrapper = await mountObservations()
    const field = wrapper.find('textarea')

    expect(field.attributes('maxlength')).toBe(String(OBSERVATION_MAX_LENGTH))
    expect(wrapper.find(`label[for="${field.attributes('id')}"]`).exists()).toBe(true)
  })

  it('mientras guarda no se puede enviar dos veces', async () => {
    const wrapper = await mountObservations()
    api.post.mockReturnValue(new Promise(() => {}))
    await write(wrapper, 'Nota nueva')
    await wrapper.find('form').trigger('submit')

    expect(api.post).toHaveBeenCalledTimes(1)
    expect(buttonWithText(wrapper, 'Guardando').attributes('disabled')).toBeDefined()
  })

  it.each([
    ['sin internet', new Error('Network Error'), 'No pudimos conectarnos. Revisa tu internet e intenta de nuevo.'],
    ['403', httpError(403), 'No tienes permiso para ver esta información.'],
    ['500', httpError(500), 'Algo salió mal. Intenta de nuevo.'],
  ])('si falla al guardar (%s), conserva lo escrito y no muestra detalles técnicos', async (_caso, error, message) => {
    const wrapper = await mountObservations()
    api.post.mockRejectedValue(error)
    await write(wrapper, 'Nota nueva')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toBe(message)
    expect(wrapper.find('textarea').element.value).toBe('Nota nueva')
    expect(wrapper.text()).not.toContain('SQLITE')
  })

  it('si no carga, "Reintentar" las vuelve a pedir', async () => {
    api.get.mockRejectedValueOnce(httpError(500))
    const wrapper = mount(StudentObservations, { props: { courseId: '1', studentId: '3' } })
    await flushPromises()
    api.get.mockResolvedValue({ data: { observations: [buildObservation()] } })
    await buttonWithText(wrapper, 'Reintentar').trigger('click')
    await flushPromises()

    expect(textsOf(wrapper)).toHaveLength(1)
  })

  it('muestra un texto con HTML como texto (R-11)', async () => {
    const text = '<img src=x onerror=alert(1)>'
    const wrapper = await mountObservations([buildObservation({ text })])

    expect(textsOf(wrapper)[0]).toContain(text)
    expect(wrapper.find('img').exists()).toBe(false)
  })

  it('no guarda nada en el navegador', async () => {
    const wrapper = await mountObservations([buildObservation()])
    await wrapper.find('textarea').setValue('Borrador ficticio')

    expect(localStorage).toHaveLength(0)
    expect(sessionStorage).toHaveLength(0)
  })
})
