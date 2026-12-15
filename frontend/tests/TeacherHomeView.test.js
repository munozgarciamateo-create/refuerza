import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../src/services/api.js', () => ({
  default: { get: vi.fn(), post: vi.fn() },
  setUnauthorizedHandler: vi.fn(),
}))

import api from '../src/services/api.js'
import { useAuthStore } from '../src/stores/auth.js'
import TeacherHomeView from '../src/views/TeacherHomeView.vue'
import { COURSES, mountAt } from './helpers/courses.js'
import { buttonWithText } from './helpers/practice.js'

const mountHome = () => mountAt('/docente', 'docente', TeacherHomeView)

beforeEach(() => {
  sessionStorage.clear()
  vi.resetAllMocks()
  setActivePinia(createPinia())
  useAuthStore().user = { id: 1, role: 'teacher', displayName: 'Prof. Rosa V.' }
  api.get.mockResolvedValue({ data: { courses: COURSES } })
})

describe('TeacherHomeView', () => {
  it('saluda y lista los cursos del docente con su número de estudiantes', async () => {
    const { wrapper } = await mountHome()

    expect(api.get).toHaveBeenCalledWith('/courses/mine')
    expect(wrapper.text()).toContain('Hola, Prof. Rosa V.')
    expect(buttonWithText(wrapper, '3ro de Secundaria A').text()).toContain('2 estudiantes')
    expect(buttonWithText(wrapper, '5to de Secundaria C').text()).toMatch(/1 estudiante(?!s)/)
  })

  it('al elegir un curso abre sus estudiantes', async () => {
    const { wrapper, router } = await mountHome()

    await buttonWithText(wrapper, '3ro de Secundaria A').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.fullPath).toBe('/docente/cursos/1')
  })

  it('"Mis ejercicios" abre la lista de ejercicios (HU-05)', async () => {
    const { wrapper, router } = await mountHome()

    await buttonWithText(wrapper, 'Mis ejercicios').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.fullPath).toBe('/docente/ejercicios')
  })

  it('sin cursos lo dice con palabras', async () => {
    api.get.mockResolvedValue({ data: { courses: [] } })
    const { wrapper } = await mountHome()

    expect(wrapper.text()).toContain('Todavía no tienes cursos.')
  })

  it('si no carga, muestra un mensaje simple y "Reintentar" vuelve a pedir los cursos', async () => {
    api.get.mockRejectedValueOnce(new Error('Network Error'))
    const { wrapper } = await mountHome()

    expect(wrapper.find('[role="alert"]').text()).toContain('No pudimos conectarnos')
    expect(wrapper.text()).not.toContain('Network')

    await buttonWithText(wrapper, 'Reintentar').trigger('click')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('3ro de Secundaria A')
  })
})
