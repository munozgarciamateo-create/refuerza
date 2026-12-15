const path = require('node:path')

require('dotenv').config()

const {
  MIN_JWT_SECRET_LENGTH,
  MIN_PASSWORD_LENGTH,
  ENCRYPTION_KEY_BYTES,
  SECONDS_PER_SECOND,
  SECONDS_PER_MINUTE,
  SECONDS_PER_HOUR,
  MAX_JWT_EXPIRES_IN_SECONDS,
  DEFAULT_JWT_EXPIRES_IN,
  DEFAULT_TRUST_PROXY_HOPS,
} = require('./utils/constants')

const DEFAULT_PORT = 3001
const DEFAULT_DB_FILE = './data/refuerza.db'
const MEMORY_DB = ':memory:'

function requireEnv(name, env = process.env) {
  const value = env[name]
  const tieneValor = typeof value === 'string' && value.trim() !== ''
  if (!tieneValor) {
    throw new Error(`Falta la variable de entorno ${name}`)
  }
  return value
}

// Solo el texto 'true' (sin importar mayúsculas ni espacios) activa la opción; cualquier otro valor es false.
function parseBoolean(value) {
  const esTexto = typeof value === 'string'
  return esTexto && value.trim().toLowerCase() === 'true'
}

// Exige la variable y un largo mínimo. El mensaje nunca incluye el valor (es un secreto).
function requireMinLength(name, env, minLength) {
  const value = requireEnv(name, env)
  const esMuyCorto = value.length < minLength
  if (esMuyCorto) {
    throw new Error(`${name} debe tener al menos ${minLength} caracteres`)
  }
  return value
}

// R-01: una clave corta permitiría adivinarla y fabricar tokens.
function resolveJwtSecret(env) {
  return requireMinLength('JWT_SECRET', env, MIN_JWT_SECRET_LENGTH)
}

// R-13: clave AES-256 de las observaciones, 32 bytes en base64 (el formato de generateValue en Render).
// Buffer.from ignora los caracteres no válidos: por eso se compara con el valor original.
function resolveObservationsKey(env) {
  const raw = requireEnv('OBSERVATIONS_ENCRYPTION_KEY', env).trim()
  const key = Buffer.from(raw, 'base64')
  const esClaveValida = key.length === ENCRYPTION_KEY_BYTES && key.toString('base64') === raw
  if (!esClaveValida) {
    throw new Error(`OBSERVATIONS_ENCRYPTION_KEY debe ser de ${ENCRYPTION_KEY_BYTES} bytes en base64`)
  }
  return key
}

// Las contraseñas de la semilla de demostración nunca se escriben en el código: vienen del entorno.
// Si la semilla está activa y falta alguna o es corta (R-02), se lanza un error y el servidor no arranca.
function resolveSeedPasswords(env, seedDemoData) {
  if (!seedDemoData) return null
  return {
    teacher: requireMinLength('SEED_TEACHER_PASSWORD', env, MIN_PASSWORD_LENGTH),
    student: requireMinLength('SEED_STUDENT_PASSWORD', env, MIN_PASSWORD_LENGTH),
  }
}

const DURATION_PATTERN = /^(\d+)([smh]?)$/
const SECONDS_BY_UNIT = Object.freeze({
  '': SECONDS_PER_SECOND,
  s: SECONDS_PER_SECOND,
  m: SECONDS_PER_MINUTE,
  h: SECONDS_PER_HOUR,
})

// "2h", "120m", "7200s" o "7200" (segundos) → número de segundos. Formato desconocido → null.
function parseDurationToSeconds(value) {
  const match = DURATION_PATTERN.exec(String(value).trim())
  if (!match) return null
  const [, amount, unit] = match
  return Number(amount) * SECONDS_BY_UNIT[unit]
}

// R-03 (RNF-01): el token dura como máximo 2 horas. Se devuelve en segundos (número) para que
// jsonwebtoken no lea un texto sin unidad como milisegundos.
function resolveJwtExpiresIn(env) {
  const raw = env.JWT_EXPIRES_IN
  const tieneValor = typeof raw === 'string' && raw.trim() !== ''
  const seconds = parseDurationToSeconds(tieneValor ? raw : DEFAULT_JWT_EXPIRES_IN)
  const esFormatoValido = seconds !== null && seconds > 0
  if (!esFormatoValido) {
    throw new Error('JWT_EXPIRES_IN tiene un formato no válido (usa por ejemplo 2h, 90m o 3600)')
  }
  if (seconds > MAX_JWT_EXPIRES_IN_SECONDS) {
    throw new Error(`JWT_EXPIRES_IN no puede superar ${DEFAULT_JWT_EXPIRES_IN}`)
  }
  return seconds
}

const NON_NEGATIVE_INTEGER_PATTERN = /^\d+$/

// R-07: cuántos proxies hay delante (Render: 1). Define de qué IP sale cada petición para el
// límite de intentos. Más saltos que proxies reales permitiría falsificar la IP con X-Forwarded-For.
function resolveTrustProxyHops(env) {
  const raw = typeof env.TRUST_PROXY_HOPS === 'string' ? env.TRUST_PROXY_HOPS.trim() : ''
  if (raw === '') return DEFAULT_TRUST_PROXY_HOPS
  const esEnteroNoNegativo = NON_NEGATIVE_INTEGER_PATTERN.test(raw)
  if (!esEnteroNoNegativo) {
    throw new Error('TRUST_PROXY_HOPS debe ser un número entero mayor o igual a 0')
  }
  return Number(raw)
}

function resolveDbFile(file) {
  if (file === MEMORY_DB) return MEMORY_DB
  return path.resolve(__dirname, '..', file)
}

// Carpeta con el build del frontend (solo en producción). Sin valor, Express no sirve el frontend.
function resolveFrontendDist(dir) {
  const tieneValor = typeof dir === 'string' && dir.trim() !== ''
  if (!tieneValor) return null
  return path.resolve(__dirname, '..', dir.trim())
}

const config = {
  port: parseInt(process.env.PORT, 10) || DEFAULT_PORT,
  jwtSecret: resolveJwtSecret(process.env),
  jwtExpiresIn: resolveJwtExpiresIn(process.env),
  observationsKey: resolveObservationsKey(process.env),
  dbFile: resolveDbFile(process.env.DB_FILE || DEFAULT_DB_FILE),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  seedDemoData: parseBoolean(process.env.SEED_DEMO_DATA),
  frontendDist: resolveFrontendDist(process.env.FRONTEND_DIST),
  trustProxyHops: resolveTrustProxyHops(process.env),
}
config.seedPasswords = resolveSeedPasswords(process.env, config.seedDemoData)

module.exports = config
module.exports.parseBoolean = parseBoolean
module.exports.resolveSeedPasswords = resolveSeedPasswords
module.exports.resolveJwtSecret = resolveJwtSecret
module.exports.resolveObservationsKey = resolveObservationsKey
module.exports.parseDurationToSeconds = parseDurationToSeconds
module.exports.resolveJwtExpiresIn = resolveJwtExpiresIn
module.exports.resolveFrontendDist = resolveFrontendDist
module.exports.resolveTrustProxyHops = resolveTrustProxyHops
