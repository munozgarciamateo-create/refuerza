// Unitarias de services/auth.service.js (HU-01a, R-07): mismo trabajo exista o no el usuario.
const bcrypt = require('bcryptjs')
const authService = require('../src/services/auth.service')
const { ValidationError, UnauthorizedError } = require('../src/utils/errors')

const WRONG_PASSWORD = 'clave-ficticia-incorrecta'

describe('auth.service.login', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('con un usuario inexistente igual compara con bcrypt (contra un hash ficticio)', async () => {
    const spy = vi.spyOn(bcrypt, 'compare')
    await expect(
      authService.login({ login: 'no.existe', password: WRONG_PASSWORD }),
    ).rejects.toBeInstanceOf(UnauthorizedError)
    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy.mock.calls[0][0]).toBe(WRONG_PASSWORD)
  })

  it('con un usuario existente y contraseña incorrecta compara una vez y lanza el mismo error', async () => {
    const spy = vi.spyOn(bcrypt, 'compare')
    const error = await authService
      .login({ login: 'ana.q', password: WRONG_PASSWORD })
      .catch((err) => err)
    expect(error).toBeInstanceOf(UnauthorizedError)
    expect(error.message).toBe('Credenciales inválidas')
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('sin datos lanza ValidationError antes de tocar bcrypt', async () => {
    const spy = vi.spyOn(bcrypt, 'compare')
    await expect(authService.login({})).rejects.toBeInstanceOf(ValidationError)
    expect(spy).not.toHaveBeenCalled()
  })

  it('getCurrentUser de un id inexistente lanza UnauthorizedError', () => {
    const NONEXISTENT_ID = 999999
    expect(() => authService.getCurrentUser(NONEXISTENT_ID)).toThrowError(UnauthorizedError)
  })
})
