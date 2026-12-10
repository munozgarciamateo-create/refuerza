const {
  AppError,
  ValidationError,
  UnauthorizedError,
  NotFoundError,
  ForbiddenError,
  ConflictError,
} = require('../src/utils/errors')

describe('errores de negocio', () => {
  it.each([
    [ValidationError, 400, 'Datos inválidos'],
    [UnauthorizedError, 401, 'No autenticado'],
    [NotFoundError, 404, 'Recurso no encontrado'],
    [ForbiddenError, 403, 'No tienes permiso para esta acción'],
  ])('%o: status %i y mensaje por defecto', (ErrorClass, status, message) => {
    const error = new ErrorClass()
    expect(error).toBeInstanceOf(AppError)
    expect(error).toBeInstanceOf(Error)
    expect(error.status).toBe(status)
    expect(error.message).toBe(message)
    expect(error.name).toBe(ErrorClass.name)
  })

  it('ValidationError conserva details (vacío por defecto)', () => {
    expect(new ValidationError().details).toEqual([])
    const details = [{ field: 'chosenOption', message: 'Debe estar entre 0 y 3' }]
    expect(new ValidationError('Datos inválidos', details).details).toEqual(details)
  })

  it('ConflictError: status 409 y campos extra (sessionId)', () => {
    const error = new ConflictError('Ya tienes una práctica en curso de este tema', { sessionId: 9 })
    expect(error).toBeInstanceOf(AppError)
    expect(error.status).toBe(409)
    expect(error.name).toBe('ConflictError')
    expect(error.extra).toEqual({ sessionId: 9 })
    expect(new ConflictError('x').extra).toEqual({})
  })

  it('acepta un mensaje propio', () => {
    expect(new NotFoundError('Tema no encontrado').message).toBe('Tema no encontrado')
  })
})
