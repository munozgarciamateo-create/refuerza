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

// R-10: lo único que el panel del docente lee de un estudiante. Ni username ni password_hash.
function findStudentsByCourse(courseId) {
  return db
    .prepare(
      `SELECT id, display_name FROM users
       WHERE course_id = ? AND role = ?
       ORDER BY display_name, id`,
    )
    .all(courseId, ROLES.STUDENT)
    .map((row) => ({ id: row.id, displayName: row.display_name }))
}

// courseId es para comprobar la pertenencia (RN-09); el servicio no lo devuelve.
function findStudentById(id) {
  const row = db
    .prepare('SELECT id, display_name, course_id FROM users WHERE id = ? AND role = ?')
    .get(id, ROLES.STUDENT)
  return row ? { id: row.id, displayName: row.display_name, courseId: row.course_id } : null
}

// El curso y los datos llegan ya comprobados por el servicio. Un username repetido viola UNIQUE.
function insertStudent({ displayName, username, passwordHash, courseId }) {
  const result = db
    .prepare(
      `INSERT INTO users (role, display_name, username, password_hash, course_id)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(ROLES.STUDENT, displayName, username, passwordHash, courseId)
  return Number(result.lastInsertRowid)
}

function updateStudentPassword(studentId, passwordHash) {
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ? AND role = ?').run(
    passwordHash,
    studentId,
    ROLES.STUDENT,
  )
}

module.exports = {
  findCredentialsByLogin,
  findPublicUserById,
  findStudentsByCourse,
  findStudentById,
  insertStudent,
  updateStudentPassword,
}
