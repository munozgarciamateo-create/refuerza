import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { TOKEN_STORAGE_KEY } from '../src/utils/constants.js'
import { buildQuestion, buildSession, buttonWithText, httpError } from './helpers/practice.js'

const apiMock = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }))

vi.mock('../src/services/api.js', () => ({
  default: apiMock,
  setUnauthorizedHandler: vi.fn(),
}))

const STUDENT = { id: 3, role: 'student', displayName: 'Ana Q.', username: 'ana.q', courseId: 1 }
const OFFLINE_MESSAGE = 'Sin conexión. Revisa tu internet e intenta de nuevo.'

// `meResult` decide qué responde /auth/me en cada momento.
let meResult

function fakeGet(url) {
  if (url === '/auth/me') return meResult()
  if (url.endsWith('/next')) return Promise.resolve({ data: { question: buildQuestion() } })
  return Promise.resolve({ data: { session: buildSession() } })
}

// Simula recargar la página en `path` con un token guardado.
async function reloadAt(path) {
  sessionStorage.setItem(TOKEN_STORAGE_KEY, 'token.de.prueba')
  window.history.replaceState(null, '', path)
  const pinia = createPinia()
  setActivePinia(pinia)
  const { default: router } = await import('../src/router/index.js')
  const { default: App } = await import('../src/App.vue')
  const wrapper = mount(App, { global: { plugins: [pinia, router] } })
  await vi.dynamicImportSettled()
  await flushPromises()
  return { wrapper, router }
}

async function retry(wrapper) {
  await buttonWithText(wrapper, 'Reintentar').trigger('click')
  await flushPromises()
  await vi.dynamicImportSettled()
  await flushPromises()
}

beforeEach(() => {
  sessionStorage.clear()
  vi.resetAllMocks()
  vi.resetModules()
  apiMock.get.mockImplementation(fakeGet)
})

describe('App: recargar con mala señal (RNF-03)', () => {
  it.each([
    ['sin internet', () => Promise.reject(new Error('Network Error'))],
    ['con un error 500', () => Promise.reject(httpError(500))],
  ])('%s conserva el token y muestra el mensaje', async (_caso, failure) => {
    meResult = failure
    const { wrapper } = await reloadAt('/practica/9')

    expect(wrapper.find('[role="alert"]').text()).toBe(OFFLINE_MESSAGE)
    expect(sessionStorage.getItem(TOKEN_STORAGE_KEY)).toBe('token.de.prueba')
    expect(window.location.pathname).toBe('/practica/9')
  })

  it('"Reintentar" con señal vuelve a la práctica que se estaba haciendo', async () => {
    meResult = () => Promise.reject(new Error('Network Error'))
    const { wrapper, router } = await reloadAt('/practica/9')

    meResult = () => Promise.resolve({ data: { user: STUDENT } })
    await retry(wrapper)

    expect(router.currentRoute.value.fullPath).toBe('/practica/9')
    expect(wrapper.text()).not.toContain(OFFLINE_MESSAGE)
    expect(wrapper.text()).toContain('Pregunta 2 de 6')
  })

  it('"Reintentar" todavía sin señal mantiene el mensaje y el token', async () => {
    meResult = () => Promise.reject(new Error('Network Error'))
    const { wrapper } = await reloadAt('/practica/9')

    await retry(wrapper)

    expect(wrapper.find('[role="alert"]').text()).toBe(OFFLINE_MESSAGE)
    expect(buttonWithText(wrapper, 'Reintentar').attributes('disabled')).toBeUndefined()
    expect(sessionStorage.getItem(TOKEN_STORAGE_KEY)).toBe('token.de.prueba')
  })

  it('si al reintentar el token ya venció (401), va al login y borra el token', async () => {
    meResult = () => Promise.reject(new Error('Network Error'))
    const { wrapper, router } = await reloadAt('/practica/9')

    meResult = () => Promise.reject(httpError(401))
    await retry(wrapper)

    expect(router.currentRoute.value.name).toBe('login')
    expect(wrapper.text()).not.toContain(OFFLINE_MESSAGE)
    expect(sessionStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
  })
})
