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

module.exports = { findQuestionById, findAnswerKeyById, exerciseExists, pickUnusedExerciseId }
