// Apoyo para las pruebas de práctica (HU-02a). Solo datos ficticios en la base en memoria.
const jwt = require('jsonwebtoken')
const { db } = require('../../src/db')
const {
  JWT_ALGORITHM,
  ROLES,
  SUBJECTS,
  MIN_LEVEL,
  OPTIONS_PER_EXERCISE,
  EXERCISE_STATUS,
  SESSION_STATUS,
} = require('../../src/utils/constants')

const NONEXISTENT_ID = 999999
const SEED_TOPIC_NAME = 'Fracciones'

let topicCounter = 0

function userIdByLogin(login) {
  return db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(login, login).id
}

function tokenFor(login, role = ROLES.STUDENT) {
  const payload = { sub: userIdByLogin(login), role }
  return jwt.sign(payload, process.env.JWT_SECRET, { algorithm: JWT_ALGORITHM, expiresIn: '1h' })
}

function seedTopicId() {
  return db.prepare('SELECT id FROM topics WHERE name = ?').get(SEED_TOPIC_NAME).id
}

function resetPractice() {
  db.prepare('DELETE FROM attempts').run()
  db.prepare('DELETE FROM practice_sessions').run()
}

// Un ejercicio por cada nivel de la lista: [1, 1, 2] crea dos de nivel 1 y uno de nivel 2.
function addExercises(topicId, levels, status = EXERCISE_STATUS.PUBLISHED) {
  const teacherId = userIdByLogin('rosa.vargas@refuerza.test')
  const insert = db.prepare(
    `INSERT INTO exercises
       (topic_id, level, statement, options, correct_option, explanation, status, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
  levels.forEach((level, i) => {
    const options = Array.from({ length: OPTIONS_PER_EXERCISE }, (_, n) => `Opción ficticia ${n}`)
    insert.run(
      topicId,
      level,
      `Enunciado ficticio ${i}`,
      JSON.stringify(options),
      i % OPTIONS_PER_EXERCISE,
      `Motivo ficticio ${i}`,
      status,
      teacherId,
    )
  })
}

function createTopic(levels, status) {
  topicCounter += 1
  const result = db
    .prepare('INSERT INTO topics (subject, name) VALUES (?, ?)')
    .run(SUBJECTS.SCIENCE, `Tema ficticio ${topicCounter}`)
  const topicId = Number(result.lastInsertRowid)
  addExercises(topicId, levels, status)
  return topicId
}

function levelsOf(count, level = MIN_LEVEL) {
  return Array.from({ length: count }, () => level)
}

function insertCompletedSession(studentId, topicId, finalLevel) {
  db.prepare(
    `INSERT INTO practice_sessions (student_id, topic_id, status, current_level, final_level, completed_at)
     VALUES (?, ?, ?, ?, ?, datetime('now'))`,
  ).run(studentId, topicId, SESSION_STATUS.COMPLETED, finalLevel, finalLevel)
}

function archiveExercises(topicId) {
  db.prepare('UPDATE exercises SET status = ? WHERE topic_id = ?').run(
    EXERCISE_STATUS.ARCHIVED,
    topicId,
  )
}

function answerKey(exerciseId) {
  const row = db
    .prepare('SELECT correct_option, explanation FROM exercises WHERE id = ?')
    .get(exerciseId)
  return { correctOption: row.correct_option, explanation: row.explanation }
}

// Otro ejercicio publicado del mismo tema, distinto del indicado.
function otherExerciseId(exerciseId) {
  return db
    .prepare(
      `SELECT id FROM exercises
       WHERE id <> ? AND topic_id = (SELECT topic_id FROM exercises WHERE id = ?)
       LIMIT 1`,
    )
    .get(exerciseId, exerciseId).id
}

function optionFor(exerciseId, acierta) {
  const { correctOption } = answerKey(exerciseId)
  return acierta ? correctOption : (correctOption + 1) % OPTIONS_PER_EXERCISE
}

function sessionRow(sessionId) {
  return db.prepare('SELECT * FROM practice_sessions WHERE id = ?').get(sessionId)
}

function attemptRows(sessionId) {
  return db.prepare('SELECT * FROM attempts WHERE session_id = ? ORDER BY id').all(sessionId)
}

// Simula una carrera: el intento ya está guardado pero la pregunta sigue como pendiente.
function forcePendingExercise(sessionId, exerciseId) {
  db.prepare('UPDATE practice_sessions SET current_exercise_id = ? WHERE id = ?').run(
    exerciseId,
    sessionId,
  )
}

module.exports = {
  NONEXISTENT_ID,
  userIdByLogin,
  tokenFor,
  seedTopicId,
  resetPractice,
  addExercises,
  createTopic,
  levelsOf,
  insertCompletedSession,
  archiveExercises,
  answerKey,
  otherExerciseId,
  optionFor,
  sessionRow,
  attemptRows,
  forcePendingExercise,
}
