const healthModel = require('../models/health.model')

// Nunca expone el mensaje de SQLite: solo "ok" o "unreachable" (docs/api.md, Salud).
function checkHealth() {
  try {
    healthModel.pingDatabase()
    return {
      isHealthy: true,
      body: { status: 'ok', db: 'ok', timestamp: new Date().toISOString() },
    }
  } catch {
    return { isHealthy: false, body: { status: 'error', db: 'unreachable' } }
  }
}

module.exports = { checkHealth }
