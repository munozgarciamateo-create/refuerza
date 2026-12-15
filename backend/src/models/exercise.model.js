const { db } = require('../db')
const { EXERCISE_STATUS } = require('../utils/constants')

// R-09: lo que el estudiante ve antes de responder. La consulta ni siquiera lee la respuesta correcta.
function toQuestion(row) {
  return {
    exerciseId: row.id,
    topicId: row.topic_id,
    level: row.level,
    statement: row.statement,
    options: JSON.parse(row.options),
  }
}

function findQuestionById(id) {
  const row = db
    .prepare('SELECT id, topic_id, level, statement, options FROM exercises WHERE id = ?')
    .get(id)
  return row ? toQuestion(row) : null
}

// Solo para corregir una respuesta ya enviada (RN-06).
function findAnswerKeyById(id) {
  const row = db.prepare('SELECT correct_option, explanation FROM exercises WHERE id = ?').get(id)
  return row ? { correctOption: row.correct_option, explanation: row.explanation } : null
}

function exerciseExists(id) {
  return db.prepare('SELECT 1 FROM exercises WHERE id = ?').get(id) !== undefined
}

// RN-05: publicado, sin usar en la sesión y del nivel más cercano (en empate, el más bajo).
// Dentro del nivel se elige al azar. Devuelve null si no queda ninguno.
function pickUnusedExerciseId({ topicId, sessionId, level }) {
  const row = db
    .prepare(
      `SELECT id FROM exercises
       WHERE topic_id = ? AND status = ?
         AND id NOT IN (SELECT exercise_id FROM attempts WHERE session_id = ?)
       ORDER BY ABS(level - ?), level, RANDOM()
       LIMIT 1`,
    )
    .get(topicId, EXERCISE_STATUS.PUBLISHED, sessionId, level)
  return row ? row.id : null
}

// HU-05: ejercicio completo, con su respuesta. Solo para el docente que lo creó, nunca para un estudiante.
const EXERCISE_COLUMNS = `id, topic_id, level, statement, options, correct_option, explanation,
  status, created_by`

function toExercise(row) {
  return {
    id: row.id,
    topicId: row.topic_id,
    level: row.level,
    statement: row.statement,
    options: JSON.parse(row.options),
    correctOption: row.correct_option,
    explanation: row.explanation,
    status: row.status,
    createdBy: row.created_by,
  }
}

function findExerciseById(id) {
  const row = db.prepare(`SELECT ${EXERCISE_COLUMNS} FROM exercises WHERE id = ?`).get(id)
  return row ? toExercise(row) : null
}

// topicId o status en null = sin ese filtro. Del más reciente al más antiguo.
function findExercisesByAuthor(teacherId, { topicId = null, status = null } = {}) {
  return db
    .prepare(
      `SELECT ${EXERCISE_COLUMNS} FROM exercises
       WHERE created_by = ? AND (? IS NULL OR topic_id = ?) AND (? IS NULL OR status = ?)
       ORDER BY id DESC`,
    )
    .all(teacherId, topicId, topicId, status, status)
    .map(toExercise)
}

function insertExercise(exercise, teacherId) {
  const row = db
    .prepare(
      `INSERT INTO exercises
         (topic_id, level, statement, options, correct_option, explanation, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       RETURNING ${EXERCISE_COLUMNS}`,
    )
    .get(
      exercise.topicId,
      exercise.level,
      exercise.statement,
      JSON.stringify(exercise.options),
      exercise.correctOption,
      exercise.explanation,
      EXERCISE_STATUS.DRAFT,
      teacherId,
    )
  return toExercise(row)
}

function updateExercise(id, exercise) {
  const row = db
    .prepare(
      `UPDATE exercises
       SET topic_id = ?, level = ?, statement = ?, options = ?, correct_option = ?, explanation = ?,
           updated_at = datetime('now')
       WHERE id = ?
       RETURNING ${EXERCISE_COLUMNS}`,
    )
    .get(
      exercise.topicId,
      exercise.level,
      exercise.statement,
      JSON.stringify(exercise.options),
      exercise.correctOption,
      exercise.explanation,
      id,
    )
  return toExercise(row)
}

function updateExerciseStatus(id, status) {
  const row = db
    .prepare(
      `UPDATE exercises SET status = ?, updated_at = datetime('now')
       WHERE id = ?
       RETURNING ${EXERCISE_COLUMNS}`,
    )
    .get(status, id)
  return toExercise(row)
}

module.exports = {
  findQuestionById,
  findAnswerKeyById,
  exerciseExists,
  pickUnusedExerciseId,
  findExerciseById,
  findExercisesByAuthor,
  insertExercise,
  updateExercise,
  updateExerciseStatus,
}
