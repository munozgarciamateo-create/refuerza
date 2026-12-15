// Límites con express-rate-limit: login (R-07) y reinicio de contraseñas (R-14).
// R-07: solo cuentan los fallos
// (skipSuccessfulRequests): un aula entera puede entrar desde la misma IP.
// La IP la decide `trust proxy` (TRUST_PROXY_HOPS). Nunca se registra el login ni la contraseña.
const { rateLimit, ipKeyGenerator } = require('express-rate-limit')
const {
  LOGIN_RATE_WINDOW_MS,
  MAX_FAILED_LOGINS_PER_ACCOUNT,
  MAX_FAILED_LOGINS_PER_IP,
  PASSWORD_RESET_WINDOW_MS,
  MAX_PASSWORD_RESETS_PER_TEACHER,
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

// R-14: cuenta todos los reinicios de un docente, también los fallidos. Va después de
// `authenticate`: la clave es el id del token, así que cambiar de IP no lo esquiva.
function createPasswordResetRateLimiter() {
  return rateLimit({
    windowMs: PASSWORD_RESET_WINDOW_MS,
    limit: MAX_PASSWORD_RESETS_PER_TEACHER,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: rejectTooManyAttempts,
    keyGenerator: (req) => String(req.user.id),
  })
}

module.exports = { createLoginRateLimiters, createPasswordResetRateLimiter }
