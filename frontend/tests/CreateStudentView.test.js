import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

vi.mock('../src/services/api.js', () => ({
  default: { get: vi.fn(), post: vi.fn() },
  setUnauthorizedHandler: vi.fn(),
}))

import api from '../src/services/api.js'
import CreateStudentView from '../src/views/CreateStudentView.vue'
import { mountAt } from './helpers/courses.js'
import { buttonWithText, httpError } from './helpers/practice.js'

// Datos ficticios.
const PASSWORD = 'clave-ficticia'
const VALID = { displayName: 'Carla R.', username: 'carla.r', password: PASSWORD }
const CREATED = { id: 8, role: 'student', displayName: 'Carla R.', username: 'carla.r', courseId: 1 }

const mountForm = () =>
  mountAt('/docente/cursos/1/estudiantes/nuevo', 'nuevo-estudiante', CreateStudentView)

async function fillAndSubmit(wrapper, values) {
  for (const [field, value] of Object.entries(values)) {
    await wrapper.find(`#${field}`).setValue(value)
  }
  await wrapper.find('form').trigger('submit')
  await flushPromises()
}

beforeEach(() => {
  vi.resetAllMocks()
  api.post.mockResolvedValue({ data: { student: CREATED } })
})

describe('CreateStudentView (HU-06)', () => {
  it('crea la cuenta en ese curso y confirma sin repetir la contraseña', async () => {
    const { wrapper } = await mountForm()
    await fillAndSubmit(wrapper, { ...VALID, displayName: ' Carla R. ', username: ' Carla.R ' })

    expect(api.post).toHaveBeenCalledExactlyOnceWith('/courses/1/students', VALID)
    expect(wrapper.text()).toContain('Carla R. ya puede entrar con el usuario carla.r')
    expect(wrapper.html()).not.toContain(PASSWORD)
  })

  it('no pide correo ni otros datos personales', async () => {
    const { wrapper } = await mountForm()

    expect(wrapper.findAll('input').map((input) => input.attributes('id'))).toEqual([
      'displayName',
      'username',
      'password',
    ])
    expect(wrapper.find('input[type="email"]').exists()).toBe(false)
  })

  it.each([
    ['displayName', 'Carla Rojas'],
    ['username', 'car'],
    ['username', 'carla r'],
    ['password', 'corta12'],
    ['password', '          '],
    ['password', 'ñ'.repeat(37)],
  ])('%s = "%s" no se envía y marca solo ese campo', async (field, value) => {
    const { wrapper } = await mountForm()
    await fillAndSubmit(wrapper, { ...VALID, [field]: value })

    expect(api.post).not.toHaveBeenCalled()
    const invalid = wrapper.findAll('[aria-invalid="true"]')
    expect(invalid.map((input) => input.attributes('id'))).toEqual([field])
    expect(wrapper.find(`#${field}-error`).text()).not.toBe('')
    expect(invalid[0].attributes('aria-describedby')).toContain(`${field}-error`)
  })

  it.each([
    [409, 'Ese usuario ya existe. Prueba con otro.'],
    [403, 'No tienes permiso para hacer esto.'],
    [400, 'Revisa los datos e intenta de nuevo.'],
    [500, 'Algo salió mal. Intenta de nuevo.'],
  ])('un %i muestra un mensaje claro y conserva lo escrito', async (status, message) => {
    api.post.mockRejectedValue(httpError(status))
    const { wrapper } = await mountForm()
    await fillAndSubmit(wrapper, VALID)

    expect(wrapper.find('[role="alert"]').text()).toBe(message)
    expect(wrapper.text()).not.toContain('SQLITE')
    expect(wrapper.find('#displayName').element.value).toBe('Carla R.')
  })

  it('un doble envío crea una sola cuenta', async () => {
    api.post.mockReturnValue(new Promise(() => {}))
    const { wrapper } = await mountForm()
    await fillAndSubmit(wrapper, VALID)
    await wrapper.find('form').trigger('submit')

    expect(api.post).toHaveBeenCalledTimes(1)
  })

  it('"Crear otra cuenta" muestra el formulario vacío', async () => {
    const { wrapper } = await mountForm()
    await fillAndSubmit(wrapper, VALID)
    await buttonWithText(wrapper, 'Crear otra cuenta').trigger('click')

    expect(wrapper.findAll('input').map((input) => input.element.value)).toEqual(['', '', ''])
  })

  it('"Volver al curso" lleva al curso', async () => {
    const { wrapper, router } = await mountForm()
    await buttonWithText(wrapper, 'Volver al curso').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.fullPath).toBe('/docente/cursos/1')
  })

  it('muestra un nombre con HTML como texto (R-11)', async () => {
    const displayName = '<img src=x onerror=alert(1)>'
    api.post.mockResolvedValue({ data: { student: { ...CREATED, displayName } } })
    const { wrapper } = await mountForm()
    await fillAndSubmit(wrapper, VALID)

    expect(wrapper.text()).toContain(displayName)
    expect(wrapper.find('img').exists()).toBe(false)
  })
})
