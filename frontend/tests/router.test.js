import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { TOKEN_STORAGE_KEY } from '../src/utils/constants.js'

const apiMock = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }))

vi.mock('../src/services/api.js', () => ({
  default: apiMock,
  setUnauthorizedHandler: vi.fn(),
}))

// Datos ficticios.
const STUDENT = { id: 3, role: 'student', displayName: 'Ana Q.', username: 'ana.q', courseId: 1 }
const TEACHER = { id: 1, role: 'teacher', displayName: 'Prof. Rosa V.', email: 'rosa.v@refuerza.test' }

beforeEach(() => {
  sessionStorage.clear()
  vi.clearAllMocks()
  vi.resetModules()
})

async function navigate(user, path) {
  if (user) {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'token.de.prueba')
    apiMock.get.mockResolvedValue({ data: { user } })
  }
  setActivePinia(createPinia())

  const { default: router } = await import('../src/router/index.js')
  await router.push(path)
  await router.isReady()
  return router.currentRoute.value.name
}

describe('guardias del router', () => {
  it('sin sesión, /temas lleva a login', async () => {
    expect(await navigate(null, '/temas')).toBe('login')
  })

  it('sin sesión, /docente lleva a login', async () => {
    expect(await navigate(null, '/docente')).toBe('login')
  })

  it('sin sesión, la raíz lleva a login', async () => {
    expect(await navigate(null, '/')).toBe('login')
  })

  it('un estudiante no entra a /docente: va a sus temas', async () => {
    expect(await navigate(STUDENT, '/docente')).toBe('temas')
  })

  it('un docente no entra a /temas: va a su panel', async () => {
    expect(await navigate(TEACHER, '/temas')).toBe('docente')
  })

  it('cada rol entra a su propia pantalla', async () => {
    expect(await navigate(STUDENT, '/temas')).toBe('temas')
    expect(await navigate(TEACHER, '/docente')).toBe('docente')
  })

  it('con sesión, /login y la raíz llevan a su pantalla', async () => {
    expect(await navigate(STUDENT, '/login')).toBe('temas')
    expect(await navigate(TEACHER, '/')).toBe('docente')
  })

  it('un token rechazado por /auth/me cierra la sesión y lleva a login', async () => {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'token.vencido')
    apiMock.get.mockRejectedValue({ response: { status: 401 } })

    expect(await navigate(null, '/temas')).toBe('login')
    expect(sessionStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
  })
})
