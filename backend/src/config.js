const path = require('node:path')

require('dotenv').config()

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

// Las contraseñas de la semilla de demostración nunca se escriben en el código: vienen del entorno.
// Si la semilla está activa y falta alguna, se lanza un error y el servidor no arranca.
function resolveSeedPasswords(env, seedDemoData) {
  if (!seedDemoData) return null
  return {
    teacher: requireEnv('SEED_TEACHER_PASSWORD', env),
    student: requireEnv('SEED_STUDENT_PASSWORD', env),
  }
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
  jwtSecret: requireEnv('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '2h',
  dbFile: resolveDbFile(process.env.DB_FILE || DEFAULT_DB_FILE),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  seedDemoData: parseBoolean(process.env.SEED_DEMO_DATA),
  frontendDist: resolveFrontendDist(process.env.FRONTEND_DIST),
}
config.seedPasswords = resolveSeedPasswords(process.env, config.seedDemoData)

module.exports = config
module.exports.parseBoolean = parseBoolean
module.exports.resolveSeedPasswords = resolveSeedPasswords
module.exports.resolveFrontendDist = resolveFrontendDist
