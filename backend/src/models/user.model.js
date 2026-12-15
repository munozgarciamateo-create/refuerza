const { db } = require('../db')
const { ROLES } = require('../utils/constants')

// Uso interno del servicio de login: es lo único que lee password_hash y nunca sale por la API.
function findCredentialsByLogin(normalizedLogin) {
  const row = db
    .prepare('SELECT id, role, password_hash FROM users WHERE email = ? OR username = ?')
    .get(normalizedLogin, normalizedLogin)
  if (!row) return null
  return { id: row.id, role: row.role, passwordHash: row.password_hash }
}

// R-10: lista blanca de campos públicos por rol (docs/api.md, objeto User). Nunca passwordHash.
function toPublicUser(row) {
  const base = { id: row.id, role: row.role, displayName: row.display_name }
  if (row.role === ROLES.STUDENT) {
    return { ...base, username: row.username, courseId: row.course_id }
  }
  return { ...base, email: row.email }
}

function findPublicUserById(id) {
  const row = db
    .prepare('SELECT id, role, display_name, email, username, course_id FROM users WHERE id = ?')
    .get(id)
  return row ? toPublicUser(row) : null
}

module.exports = { findCredentialsByLogin, findPublicUserById }
