// Traduce cualquier error al formato único de docs/api.md: { error, details? }.
// Nunca devuelve stack, SQL ni mensajes internos de SQLite.

const { HTTP_STATUS } = require('../utils/constants')
const { AppError, ValidationError, ConflictError, NotFoundError } = require('../utils/errors')

const GENERIC_ERROR_MESSAGE = 'Error interno del servidor'
const INVALID_JSON_MESSAGE = 'JSON inválido'
const JSON_PARSE_ERROR_TYPE = 'entity.parse.failed'

function notFound(req, res, next) {
  next(new NotFoundError('Ruta no encontrada'))
}

function buildBody(err) {
  const body = { error: err.message }
  const tieneDetalles = err instanceof ValidationError && err.details.length > 0
  if (tieneDetalles) {
    body.details = err.details
  }
  if (err instanceof ConflictError) {
    return { ...err.extra, ...body }
  }
  return body
}

// Solo método, ruta (sin query) y stack: nunca body, cabeceras (token) ni query.
function logUnexpected(err, req) {
  const esEntornoDeTest = process.env.NODE_ENV === 'test'
  if (esEntornoDeTest) return
  console.error(`[error] ${req.method} ${req.path}`, err.stack)
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json(buildBody(err))
  }

  const esJsonMalFormado = err.type === JSON_PARSE_ERROR_TYPE
  if (esJsonMalFormado) {
    return res.status(HTTP_STATUS.BAD_REQUEST).json({ error: INVALID_JSON_MESSAGE })
  }

  logUnexpected(err, req)
  return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({ error: GENERIC_ERROR_MESSAGE })
}

module.exports = { notFound, errorHandler }
