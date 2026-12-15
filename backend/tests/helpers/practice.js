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
const { needsReinforcement } = require('../../src/utils/validators')

const NONEXISTENT_ID = 999999
const SEED_TOPIC_NAME = 'Fracciones'

// Cuentas creadas a mano en la base: nunca inician sesión, así que no necesitan un hash real.
const UNUSABLE_HASH = 'sin-clave'

let topicCounter = 0
let studentCounter = 0
let teacherCounter = 0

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

// Práctica con su resultado ya guardado (HU-03). `minute` fija el orden entre prácticas.
function insertPractice({
  studentId,
  topicId,
  correct,
  answered,
  level = MIN_LEVEL,
  minute = 0,
  status = SESSION_STATUS.COMPLETED,
}) {
  const estaCompletada = status === SESSION_STATUS.COMPLETED
  const necesitaRefuerzo = estaCompletada ? needsReinforcement(correct, answered) : null
  const date = `2026-12-10 15:${String(minute).padStart(2, '0')}:00`
  const result = db
    .prepare(
      `INSERT INTO practice_sessions
         (student_id, topic_id, status, current_level, final_level, answered_count, correct_count,
          needs_reinforcement, started_at, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      studentId,
      topicId,
      status,
      level,
      estaCompletada ? level : null,
      answered,
      correct,
      necesitaRefuerzo === null ? null : Number(necesitaRefuerzo),
      date,
      estaCompletada ? date : null,
    )
  return Number(result.lastInsertRowid)
}

// Docente nuevo con un curso propio: cada prueba tiene su contador de reinicios (R-14).
function createTeacher() {
  teacherCounter += 1
  const login = `docente.ficticio.${teacherCounter}@refuerza.test`
  db.prepare('INSERT INTO users (role, display_name, email, password_hash) VALUES (?, ?, ?, ?)').run(
    ROLES.TEACHER,
    `Prof. Ficticio ${teacherCounter}`,
    login,
    UNUSABLE_HASH,
  )
  const courseId = createCourse(login, `Curso ficticio ${teacherCounter}`)
  return { token: tokenFor(login, ROLES.TEACHER), courseId }
}

function userRow(id) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id)
}

function countUsers() {
  return db.prepare('SELECT COUNT(*) AS count FROM users').get().count
}

function courseIdOf(teacherLogin) {
  return db
    .prepare('SELECT id FROM courses WHERE teacher_id = ? ORDER BY id LIMIT 1')
    .get(userIdByLogin(teacherLogin)).id
}

function createCourse(teacherLogin, name) {
  const result = db
    .prepare('INSERT INTO courses (name, teacher_id) VALUES (?, ?)')
    .run(name, userIdByLogin(teacherLogin))
  return Number(result.lastInsertRowid)
}

function createStudent(courseId, displayName) {
  studentCounter += 1
  const result = db
    .prepare(
      `INSERT INTO users (role, display_name, username, password_hash, course_id)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(ROLES.STUDENT, displayName, `ficticio.${studentCounter}`, UNUSABLE_HASH, courseId)
  return Number(result.lastInsertRowid)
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
  insertPractice,
  courseIdOf,
  createCourse,
  createStudent,
  createTeacher,
  userRow,
  countUsers,
  archiveExercises,
  answerKey,
  otherExerciseId,
  optionFor,
  sessionRow,
  attemptRows,
  forcePendingExercise,
}
