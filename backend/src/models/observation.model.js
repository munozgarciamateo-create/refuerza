const { db } = require('../db')

// HU-08: este modelo solo ve datos cifrados. Cifrar y descifrar es tarea del servicio.
const OBSERVATION_COLUMNS = `id, ciphertext, iv, auth_tag,
  strftime('%Y-%m-%dT%H:%M:%fZ', created_at) AS created_at`

function toEncryptedObservation(row) {
  return {
    id: row.id,
    ciphertext: row.ciphertext,
    iv: row.iv,
    authTag: row.auth_tag,
    createdAt: row.created_at,
  }
}

function insertObservation({ studentId, teacherId, ciphertext, iv, authTag }) {
  const row = db
    .prepare(
      `INSERT INTO student_observations (student_id, teacher_id, ciphertext, iv, auth_tag)
       VALUES (?, ?, ?, ?, ?)
       RETURNING ${OBSERVATION_COLUMNS}`,
    )
    .get(studentId, teacherId, ciphertext, iv, authTag)
  return toEncryptedObservation(row)
}

// De la más reciente a la más antigua; solo las que escribió ese docente.
function findObservations(studentId, teacherId) {
  return db
    .prepare(
      `SELECT ${OBSERVATION_COLUMNS}
       FROM student_observations
       WHERE student_id = ? AND teacher_id = ?
       ORDER BY student_observations.created_at DESC, id DESC`,
    )
    .all(studentId, teacherId)
    .map(toEncryptedObservation)
}

module.exports = { insertObservation, findObservations }
