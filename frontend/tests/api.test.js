import { describe, it, expect, vi, beforeEach } from 'vitest'
import api, { setUnauthorizedHandler } from '../src/services/api.js'
import { TOKEN_STORAGE_KEY } from '../src/utils/constants.js'

// Adaptador falso de axios: ninguna petición sale a la red.
function respondWith(status, data = {}) {
  const adapter = vi.fn(async (config) => {
    const response = { status, data, headers: {}, config, statusText: String(status) }
    if (status >= 400) {
      const error = new Error(`Request failed with status code ${status}`)
      error.config = config
      error.response = response
      throw error
    }
    return response
  })
  api.defaults.adapter = adapter
  return adapter
}

let onUnauthorized

beforeEach(() => {
  sessionStorage.clear()
  onUnauthorized = vi.fn()
  setUnauthorizedHandler(onUnauthorized)
})

describe('services/api', () => {
  it('agrega Authorization: Bearer cuando hay token', async () => {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'token.de.prueba')
    const adapter = respondWith(200)

    await api.get('/auth/me')

    expect(adapter.mock.calls[0][0].headers.Authorization).toBe('Bearer token.de.prueba')
  })

  it('no agrega Authorization si no hay token', async () => {
    const adapter = respondWith(200)

    await api.get('/health')

    expect(adapter.mock.calls[0][0].headers.Authorization).toBeUndefined()
  })

  it('un 401 con sesión llama al manejador para cerrar la sesión', async () => {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'token.vencido')
    respondWith(401, { error: 'Token inválido o expirado' })

    await expect(api.get('/auth/me')).rejects.toMatchObject({ response: { status: 401 } })
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
  })

  it('un 403 no cierra la sesión: la vista muestra el mensaje', async () => {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'token.de.prueba')
    respondWith(403, { error: 'No tienes permiso para esta acción' })

    await expect(api.get('/courses/2/progress')).rejects.toMatchObject({ response: { status: 403 } })
    expect(onUnauthorized).not.toHaveBeenCalled()
  })

  it('el 401 del login no cierra sesión: la vista muestra "Credenciales inválidas"', async () => {
    respondWith(401, { error: 'Credenciales inválidas' })

    await expect(api.post('/auth/login', { login: 'x', password: 'y' })).rejects.toBeTruthy()
    expect(onUnauthorized).not.toHaveBeenCalled()
  })
})
