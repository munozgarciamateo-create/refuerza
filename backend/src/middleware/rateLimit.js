// R-07: límite de intentos de login con express-rate-limit. Solo cuentan los fallos
// (skipSuccessfulRequests): un aula entera puede entrar desde la misma IP.
// La IP la decide `trust proxy` (TRUST_PROXY_HOPS). Nunca se registra el login ni la contraseña.
const { rateLimit, ipKeyGenerator } = require('express-rate-limit')
const {
  LOGIN_RATE_WINDOW_MS,
  MAX_FAILED_LOGINS_PER_ACCOUNT,
  MAX_FAILED_LOGINS_PER_IP,
} = require('../utils/constants')
const { TooManyRequestsError } = require('../utils/errors')
const { normalizeLogin } = require('../utils/validators')

function rejectTooManyAttempts(req, res, next) {
  next(new TooManyRequestsError())
}

function failedLoginLimiter(limit, keyGenerator) {
  return rateLimit({
    windowMs: LOGIN_RATE_WINDOW_MS,
    limit,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: rejectTooManyAttempts,
    ...(keyGenerator && { keyGenerator }),
  })
}

// ipKeyGenerator agrupa IPv6 por subred para que no se esquive el límite cambiando de dirección.
function accountKey(req) {
  return `${ipKeyGenerator(req.ip)}|${normalizeLogin(req.body?.login)}`
}

// Por IP (amplio) y por IP + cuenta (estricto). Instancias nuevas en cada llamada: cada
// router tiene sus propios contadores.
function createLoginRateLimiters() {
  return [
    failedLoginLimiter(MAX_FAILED_LOGINS_PER_IP),
    failedLoginLimiter(MAX_FAILED_LOGINS_PER_ACCOUNT, accountKey),
  ]
}

module.exports = { createLoginRateLimiters }
