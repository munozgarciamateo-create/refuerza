import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

// Sin llamadas reales: el cliente HTTP es un doble de prueba.
vi.mock('../src/services/api.js', () => ({
  default: { get: vi.fn(), post: vi.fn() },
  setUnauthorizedHandler: vi.fn(),
}))

import api from '../src/services/api.js'
import { useAuthStore } from '../src/stores/auth.js'
import { TOKEN_STORAGE_KEY } from '../src/utils/constants.js'

// Datos ficticios.
const STUDENT = { id: 3, role: 'student', displayName: 'Ana Q.', username: 'ana.q', courseId: 1 }
const TOKEN = 'token.de.prueba'

function unauthorized() {
  const error = new Error('Request failed with status code 401')
  error.response = { status: 401, data: { error: 'Credenciales inválidas' } }
  return error
}

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  vi.clearAllMocks()
  setActivePinia(createPinia())
})

describe('store auth', () => {
  it('login correcto guarda el token en sessionStorage (no en localStorage) y el usuario', async () => {
    api.post.mockResolvedValue({ data: { token: TOKEN, user: STUDENT } })
    const auth = useAuthStore()

    await auth.login('ana.q', 'clave-ficticia')

    expect(api.post).toHaveBeenCalledWith('/auth/login', { login: 'ana.q', password: 'clave-ficticia' })
    expect(sessionStorage.getItem(TOKEN_STORAGE_KEY)).toBe(TOKEN)
    expect(localStorage.length).toBe(0)
    expect(auth.user).toEqual(STUDENT)
    expect(auth.estaAutenticado).toBe(true)
    expect(auth.esEstudiante).toBe(true)
    expect(auth.esDocente).toBe(false)
  })

  it('no guarda el usuario en el navegador, solo el token', async () => {
    api.post.mockResolvedValue({ data: { token: TOKEN, user: STUDENT } })
    await useAuthStore().login('ana.q', 'clave-ficticia')

    expect(sessionStorage.length).toBe(1)
    expect(JSON.stringify({ ...sessionStorage })).not.toContain('Ana Q.')
  })

  it('con error 401 rechaza y no guarda sesión', async () => {
    api.post.mockRejectedValue(unauthorized())
    const auth = useAuthStore()

    await expect(auth.login('ana.q', 'mala')).rejects.toMatchObject({ response: { status: 401 } })
    expect(sessionStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
    expect(auth.user).toBeNull()
    expect(auth.estaAutenticado).toBe(false)
  })

  it('logout borra el token y el usuario', async () => {
    api.post.mockResolvedValue({ data: { token: TOKEN, user: STUDENT } })
    const auth = useAuthStore()
    await auth.login('ana.q', 'clave-ficticia')

    auth.logout()

    expect(sessionStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
    expect(auth.token).toBeNull()
    expect(auth.user).toBeNull()
    expect(auth.estaAutenticado).toBe(false)
  })

  it('loadMe recupera el usuario desde /auth/me con el token guardado', async () => {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, TOKEN)
    api.get.mockResolvedValue({ data: { user: STUDENT } })
    const auth = useAuthStore()

    await auth.loadMe()

    expect(api.get).toHaveBeenCalledWith('/auth/me')
    expect(auth.token).toBe(TOKEN)
    expect(auth.user).toEqual(STUDENT)
  })
})
