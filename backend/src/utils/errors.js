// Errores de negocio con su código HTTP. El middleware de errores los traduce al
// formato único de docs/api.md: { error, details? } (+ campos extra en ConflictError).

const { HTTP_STATUS } = require('./constants')

class AppError extends Error {
  constructor(message, status) {
    super(message)
    this.name = new.target.name
    this.status = status
  }
}

class ValidationError extends AppError {
  constructor(message = 'Datos inválidos', details = []) {
    super(message, HTTP_STATUS.BAD_REQUEST)
    this.details = details
  }
}

class UnauthorizedError extends AppError {
  constructor(message = 'No autenticado') {
    super(message, HTTP_STATUS.UNAUTHORIZED)
  }
}

class NotFoundError extends AppError {
  constructor(message = 'Recurso no encontrado') {
    super(message, HTTP_STATUS.NOT_FOUND)
  }
}

class ForbiddenError extends AppError {
  constructor(message = 'No tienes permiso para esta acción') {
    super(message, HTTP_STATUS.FORBIDDEN)
  }
}

class ConflictError extends AppError {
  // extra: campos adicionales del cuerpo de respuesta (p. ej. { sessionId } en RN-04).
  constructor(message, extra = {}) {
    super(message, HTTP_STATUS.CONFLICT)
    this.extra = extra
  }
}

// R-07: límite de intentos de login superado.
class TooManyRequestsError extends AppError {
  constructor(message = 'Demasiados intentos. Espera unos minutos.') {
    super(message, HTTP_STATUS.TOO_MANY_REQUESTS)
  }
}

module.exports = {
  AppError,
  ValidationError,
  UnauthorizedError,
  NotFoundError,
  ForbiddenError,
  ConflictError,
  TooManyRequestsError,
}
