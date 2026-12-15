import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'

vi.mock('../src/services/api.js', () => ({
  default: { get: vi.fn(), post: vi.fn() },
  setUnauthorizedHandler: vi.fn(),
}))

import api from '../src/services/api.js'
import LoginView from '../src/views/LoginView.vue'

const Vacia = { template: '<div />' }

function httpError(status, message) {
  const error = new Error(`Request failed with status code ${status}`)
  error.response = { status, data: { error: message } }
  return error
}

async function mountLogin() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/login', name: 'login', component: LoginView },
      { path: '/temas', name: 'temas', component: Vacia },
      { path: '/docente', name: 'docente', component: Vacia },
    ],
  })
  router.push('/login')
  await router.isReady()
  const wrapper = mount(LoginView, { global: { plugins: [router] } })
  return { wrapper, router }
}

async function submit(wrapper) {
  await wrapper.find('#login').setValue('ana.q')
  await wrapper.find('#password').setValue('clave-ficticia')
  await wrapper.find('form').trigger('submit')
  await flushPromises()
}

beforeEach(() => {
  sessionStorage.clear()
  vi.clearAllMocks()
  setActivePinia(createPinia())
})

describe('LoginView', () => {
  it('muestra los campos, el botón Entrar y la nota para recuperar la contraseña', async () => {
    const { wrapper } = await mountLogin()

    expect(wrapper.find('label[for="login"]').text()).toBe('Usuario o correo')
    expect(wrapper.find('label[for="password"]').text()).toBe('Contraseña')
    expect(wrapper.find('#password').attributes('type')).toBe('password')
    expect(wrapper.find('button[type="submit"]').text()).toBe('Entrar')
    expect(wrapper.text()).toContain('¿Olvidaste tu contraseña? Pídele a tu profe que la reinicie.')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it('con 401 muestra "Credenciales inválidas"', async () => {
    api.post.mockRejectedValue(httpError(401, 'Credenciales inválidas'))
    const { wrapper } = await mountLogin()

    await submit(wrapper)

    expect(wrapper.find('[role="alert"]').text()).toBe('Credenciales inválidas')
  })

  it('con 429 muestra el aviso de demasiados intentos', async () => {
    api.post.mockRejectedValue(httpError(429, 'Demasiados intentos. Espera unos minutos.'))
    const { wrapper } = await mountLogin()

    await submit(wrapper)

    expect(wrapper.find('[role="alert"]').text()).toBe('Demasiados intentos. Espera unos minutos.')
  })

  it('un error de red muestra un mensaje simple, sin detalles técnicos', async () => {
    api.post.mockRejectedValue(new Error('Network Error'))
    const { wrapper } = await mountLogin()

    await submit(wrapper)

    const alerta = wrapper.find('[role="alert"]').text()
    expect(alerta).not.toContain('Network')
    expect(alerta).not.toContain('status code')
    expect(alerta.length).toBeGreaterThan(0)
  })

  it('el texto del servidor se muestra como texto, no como HTML (R-11)', async () => {
    api.post.mockRejectedValue(httpError(401, '<img src=x onerror=alert(1)>'))
    const { wrapper } = await mountLogin()

    await submit(wrapper)

    expect(wrapper.find('[role="alert"] img').exists()).toBe(false)
  })

  it('un estudiante que entra va a sus temas', async () => {
    api.post.mockResolvedValue({
      data: { token: 't', user: { id: 3, role: 'student', displayName: 'Ana Q.' } },
    })
    const { wrapper, router } = await mountLogin()

    await submit(wrapper)

    expect(router.currentRoute.value.name).toBe('temas')
  })

  it('un docente que entra va a su panel', async () => {
    api.post.mockResolvedValue({
      data: { token: 't', user: { id: 1, role: 'teacher', displayName: 'Prof. Rosa V.' } },
    })
    const { wrapper, router } = await mountLogin()

    await submit(wrapper)

    expect(router.currentRoute.value.name).toBe('docente')
  })
})
