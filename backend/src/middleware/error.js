// Traduce cualquier error al formato único de docs/api.md: { error, details? }.
// Nunca devuelve stack, SQL ni mensajes internos de SQLite.

const {
  HTTP_STATUS,
  HTTP_CLIENT_ERROR_MIN,
  HTTP_CLIENT_ERROR_MAX,
  CONFLICT_EXTRA_ALLOWED_FIELDS,
} = require('../utils/constants')
const { AppError, ValidationError, ConflictError, NotFoundError } = require('../utils/errors')

const GENERIC_ERROR_MESSAGE = 'Error interno del servidor'
const INVALID_JSON_MESSAGE = 'JSON inválido'
const GENERIC_CLIENT_ERROR_MESSAGE = 'Petición inválida'
const JSON_PARSE_ERROR_TYPE = 'entity.parse.failed'
const CLIENT_BODY_ERROR_MESSAGES = Object.freeze({
  [HTTP_STATUS.PAYLOAD_TOO_LARGE]: 'El cuerpo de la petición es demasiado grande',
  [HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE]: 'Tipo de contenido no soportado',
})

function notFound(req, res, next) {
  next(new NotFoundError('Ruta no encontrada'))
}

// R-06: del extra de un 409 solo pasan los campos de la lista de permitidos.
function pickAllowedExtra(extra) {
  const permitidos = {}
  for (const campo of CONFLICT_EXTRA_ALLOWED_FIELDS) {
    if (Object.hasOwn(extra, campo)) {
      permitidos[campo] = extra[campo]
    }
  }
  return permitidos
}

function buildBody(err) {
  const body = { error: err.message }
  const tieneDetalles = err instanceof ValidationError && err.details.length > 0
  if (tieneDetalles) {
    body.details = err.details
  }
  if (err instanceof ConflictError) {
    // `body` va al final: el extra nunca sobrescribe `error`.
    return { ...pickAllowedExtra(err.extra), ...body }
  }
  return body
}

// R-05: los errores de body-parser traen `type` y un status 4xx (400, 413, 415…).
function isClientBodyError(err) {
  const tieneTipo = typeof err.type === 'string'
  const esStatusDeCliente =
    err.status >= HTTP_CLIENT_ERROR_MIN && err.status <= HTTP_CLIENT_ERROR_MAX
  return tieneTipo && esStatusDeCliente
}

function clientBodyErrorMessage(err) {
  if (err.type === JSON_PARSE_ERROR_TYPE) return INVALID_JSON_MESSAGE
  return CLIENT_BODY_ERROR_MESSAGES[err.status] ?? GENERIC_CLIENT_ERROR_MESSAGE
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

  // Error del cliente: su código y un mensaje genérico, sin stack en la respuesta ni en el log.
  if (isClientBodyError(err)) {
    return res.status(err.status).json({ error: clientBodyErrorMessage(err) })
  }

  logUnexpected(err, req)
  return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({ error: GENERIC_ERROR_MESSAGE })
}

module.exports = { notFound, errorHandler }
