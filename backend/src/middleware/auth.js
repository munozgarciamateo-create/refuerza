const jwt = require('jsonwebtoken')
const config = require('../config')
const { ROLES, JWT_ALGORITHM } = require('../utils/constants')
const { UnauthorizedError, ForbiddenError } = require('../utils/errors')

const BEARER_PREFIX = 'Bearer '
const VALID_ROLES = Object.values(ROLES)

function extractBearerToken(header) {
  const esBearer = typeof header === 'string' && header.startsWith(BEARER_PREFIX)
  if (!esBearer) return null
  const token = header.slice(BEARER_PREFIX.length).trim()
  return token || null
}

// Fija el algoritmo: rechaza tokens "alg: none" y confusión de algoritmos.
function verifyToken(token) {
  try {
    return jwt.verify(token, config.jwtSecret, { algorithms: [JWT_ALGORITHM] })
  } catch {
    return null
  }
}

function isValidPayload(payload) {
  const tieneId = Number.isInteger(payload?.sub) && payload.sub > 0
  const tieneRolValido = VALID_ROLES.includes(payload?.role)
  return tieneId && tieneRolValido
}

function authenticate(req, res, next) {
  const token = extractBearerToken(req.headers.authorization)
  if (!token) {
    return next(new UnauthorizedError('Token no proporcionado'))
  }

  const payload = verifyToken(token)
  if (!isValidPayload(payload)) {
    return next(new UnauthorizedError('Token inválido o expirado'))
  }

  req.user = { id: payload.sub, role: payload.role }
  return next()
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError())
    }
    const tienePermiso = roles.includes(req.user.role)
    return tienePermiso ? next() : next(new ForbiddenError())
  }
}

module.exports = { authenticate, authorize }
