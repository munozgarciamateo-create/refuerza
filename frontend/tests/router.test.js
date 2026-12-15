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

// La navegación se detiene, así que no se espera a router.isReady().
async function navigateWithoutSignal(path) {
  setActivePinia(createPinia())
  const { default: router } = await import('../src/router/index.js')
  await router.push(path)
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

  it('un estudiante entra a /practica/:id', async () => {
    expect(await navigate(STUDENT, '/practica/9')).toBe('practica')
  })

  it('un docente no entra a /practica/:id: va a su panel', async () => {
    expect(await navigate(TEACHER, '/practica/9')).toBe('docente')
  })

  it('sin sesión, /practica/:id lleva a login', async () => {
    expect(await navigate(null, '/practica/9')).toBe('login')
  })

  it('un id que no es un número lleva a los temas', async () => {
    expect(await navigate(STUDENT, '/practica/abc')).toBe('temas')
  })

  it.each([
    ['/docente/cursos/1', 'curso'],
    ['/docente/cursos/1/estudiantes/3', 'estudiante'],
    ['/docente/cursos/1/estudiantes/nuevo', 'nuevo-estudiante'],
    ['/docente/ejercicios', 'ejercicios'],
    ['/docente/ejercicios/nuevo', 'nuevo-ejercicio'],
    ['/docente/ejercicios/17/editar', 'editar-ejercicio'],
  ])('%s es solo para el docente', async (path, name) => {
    expect(await navigate(null, path)).toBe('login')
    expect(await navigate(STUDENT, path)).toBe('temas')
    expect(await navigate(TEACHER, path)).toBe(name)
  })

  it('un curso o estudiante que no es un número lleva al panel', async () => {
    expect(await navigate(TEACHER, '/docente/cursos/abc')).toBe('docente')
    expect(await navigate(TEACHER, '/docente/cursos/1/estudiantes/abc')).toBe('docente')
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

  it.each([
    ['un error de red', new Error('Network Error')],
    ['un error 500', { response: { status: 500 } }],
  ])('%s en /auth/me no cierra la sesión: conserva el token y la ruta pedida', async (_caso, error) => {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'token.de.prueba')
    apiMock.get.mockRejectedValue(error)

    expect(await navigateWithoutSignal('/practica/9')).not.toBe('login')

    const { useAuthStore } = await import('../src/stores/auth.js')
    const auth = useAuthStore()
    expect(sessionStorage.getItem(TOKEN_STORAGE_KEY)).toBe('token.de.prueba')
    expect(auth.sinConexion).toBe(true)
    expect(auth.rutaPendiente).toBe('/practica/9')
  })
})
