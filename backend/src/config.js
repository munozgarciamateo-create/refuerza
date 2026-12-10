const path = require('node:path')

require('dotenv').config()

const DEFAULT_PORT = 3001
const DEFAULT_DB_FILE = './data/labreserva.db'
const MEMORY_DB = ':memory:'

function requireEnv(name) {
  const value = process.env[name]
  const tieneValor = typeof value === 'string' && value.trim() !== ''
  if (!tieneValor) {
    throw new Error(`Falta la variable de entorno ${name}`)
  }
  return value
}

function resolveDbFile(file) {
  if (file === MEMORY_DB) return MEMORY_DB
  return path.resolve(__dirname, '..', file)
}

const config = {
  port: parseInt(process.env.PORT, 10) || DEFAULT_PORT,
  jwtSecret: requireEnv('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '2h',
  dbFile: resolveDbFile(process.env.DB_FILE || DEFAULT_DB_FILE),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
}

module.exports = config
