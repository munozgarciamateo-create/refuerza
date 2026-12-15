// Apoyo para las pruebas de observaciones (HU-08): mira la base por dentro, sin pasar por la app.
const { db } = require('../../src/db')

function observationRows() {
  return db.prepare('SELECT * FROM student_observations ORDER BY id').all()
}

function clearObservations() {
  db.prepare('DELETE FROM student_observations').run()
}

// Los bytes del archivo SQLite completo: lo que vería quien copie la base.
function databaseDump() {
  return db.serialize()
}

function tamperLastObservation() {
  const row = observationRows().at(-1)
  const altered = Buffer.from(row.ciphertext)
  altered[0] ^= 1
  db.prepare('UPDATE student_observations SET ciphertext = ? WHERE id = ?').run(altered, row.id)
}

// Copia el registro cifrado tal cual a otro estudiante.
function copyLastObservationTo(studentId) {
  const row = observationRows().at(-1)
  db.prepare(
    `INSERT INTO student_observations (student_id, teacher_id, ciphertext, iv, auth_tag)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(studentId, row.teacher_id, row.ciphertext, row.iv, row.auth_tag)
}

function setCreatedAt(id, date) {
  db.prepare('UPDATE student_observations SET created_at = ? WHERE id = ?').run(date, id)
}

function setCourseTeacher(courseId, teacherId) {
  db.prepare('UPDATE courses SET teacher_id = ? WHERE id = ?').run(teacherId, courseId)
}

module.exports = {
  observationRows,
  clearObservations,
  databaseDump,
  tamperLastObservation,
  copyLastObservationTo,
  setCreatedAt,
  setCourseTeacher,
}
