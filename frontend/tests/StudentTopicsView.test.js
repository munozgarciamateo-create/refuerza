import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'

vi.mock('../src/services/api.js', () => ({
  default: { get: vi.fn(), post: vi.fn() },
  setUnauthorizedHandler: vi.fn(),
}))

import api from '../src/services/api.js'
import { useAuthStore } from '../src/stores/auth.js'
import StudentTopicsView from '../src/views/StudentTopicsView.vue'
import { buildSession, buttonWithText, httpError } from './helpers/practice.js'

const Vacia = { template: '<div />' }
const TOPICS = [
  { id: 3, subject: 'science', name: 'La célula', publishedCount: 5 },
  { id: 1, subject: 'math', name: 'Fracciones', publishedCount: 15 },
  { id: 4, subject: 'reading', name: 'Idea principal', publishedCount: 5 },
  { id: 2, subject: 'math', name: 'Ecuaciones lineales', publishedCount: 15 },
]

async function mountTopics() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/temas', name: 'temas', component: StudentTopicsView },
      { path: '/practica/:id', name: 'practica', component: Vacia },
      { path: '/login', name: 'login', component: Vacia },
    ],
  })
  router.push('/temas')
  await router.isReady()
  const wrapper = mount(StudentTopicsView, { global: { plugins: [router] } })
  await flushPromises()
  return { wrapper, router }
}

async function chooseTopic(wrapper, name) {
  await buttonWithText(wrapper, name).trigger('click')
  await flushPromises()
}

beforeEach(() => {
  sessionStorage.clear()
  vi.resetAllMocks()
  setActivePinia(createPinia())
  useAuthStore().user = { id: 3, role: 'student', displayName: 'Ana Q.' }
  api.get.mockResolvedValue({ data: { topics: TOPICS } })
})

describe('StudentTopicsView', () => {
  it('saluda, agrupa los temas por materia y muestra el aviso de la nota', async () => {
    const { wrapper } = await mountTopics()

    expect(api.get).toHaveBeenCalledWith('/topics')
    expect(wrapper.text()).toContain('Hola, Ana Q.')
    expect(wrapper.find('h1').text()).toBe('¿Qué quieres practicar?')
    expect(wrapper.text()).toContain('Esta práctica no afecta tu nota.')

    const sections = wrapper.findAll('section')
    expect(sections.map((section) => section.find('h2').text())).toEqual([
      'Matemáticas',
      'Lectura',
      'Ciencias',
    ])
    expect(sections[0].text()).toContain('Fracciones')
    expect(sections[0].text()).toContain('Ecuaciones lineales')
    expect(sections[0].text()).not.toContain('La célula')
  })

  it('al elegir un tema crea la sesión y abre la práctica', async () => {
    api.post.mockResolvedValue({ data: { session: buildSession({ id: 12 }) } })
    const { wrapper, router } = await mountTopics()

    await chooseTopic(wrapper, 'Fracciones')

    expect(api.post).toHaveBeenCalledWith('/practice-sessions', { topicId: 1 })
    expect(router.currentRoute.value.fullPath).toBe('/practica/12')
  })

  it('un 409 con sessionId continúa esa sesión, sin mostrar un error', async () => {
    api.post.mockRejectedValue(
      httpError(409, { error: 'Ya tienes una práctica en curso de este tema', sessionId: 7 }),
    )
    const { wrapper, router } = await mountTopics()

    await chooseTopic(wrapper, 'Fracciones')

    expect(router.currentRoute.value.fullPath).toBe('/practica/7')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it('un 409 sin sessionId explica que faltan ejercicios y permite elegir otro tema', async () => {
    api.post.mockRejectedValue(httpError(409))
    const { wrapper, router } = await mountTopics()

    await chooseTopic(wrapper, 'Fracciones')

    expect(router.currentRoute.value.name).toBe('temas')
    expect(wrapper.find('[role="alert"]').text()).toBe(
      'Este tema todavía no tiene ejercicios suficientes.',
    )
    expect(buttonWithText(wrapper, 'Fracciones').attributes('disabled')).toBeUndefined()
  })

  it('mientras se crea la sesión no se puede tocar otro tema', async () => {
    api.post.mockReturnValue(new Promise(() => {}))
    const { wrapper } = await mountTopics()

    await chooseTopic(wrapper, 'Fracciones')

    expect(buttonWithText(wrapper, 'La célula').attributes('disabled')).toBeDefined()
  })

  it('si la lista no carga, muestra un mensaje simple y "Reintentar" la vuelve a pedir', async () => {
    api.get.mockRejectedValueOnce(new Error('Network Error'))
    const { wrapper } = await mountTopics()

    const alerta = wrapper.find('[role="alert"]').text()
    expect(alerta).toContain('No pudimos conectarnos')
    expect(alerta).not.toContain('Network')

    await buttonWithText(wrapper, 'Reintentar').trigger('click')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Fracciones')
  })

  it('sin temas lo dice con palabras', async () => {
    api.get.mockResolvedValue({ data: { topics: [] } })
    const { wrapper } = await mountTopics()

    expect(wrapper.text()).toContain('Todavía no hay temas para practicar.')
  })
})
