const { db } = require('../db')

function toAttempt(row) {
  return {
    id: row.id,
    sessionId: row.session_id,
    exerciseId: row.exercise_id,
    chosenOption: row.chosen_option,
    isCorrect: Boolean(row.is_correct),
    levelAtAttempt: row.level_at_attempt,
  }
}

// RN-06: el intento es inmutable, por eso este modelo no tiene funciones para editar ni borrar.
function insertAttempt({ sessionId, exerciseId, chosenOption, isCorrect, levelAtAttempt }) {
  const row = db
    .prepare(
      `INSERT INTO attempts (session_id, exercise_id, chosen_option, is_correct, level_at_attempt)
       VALUES (?, ?, ?, ?, ?)
       RETURNING id, session_id, exercise_id, chosen_option, is_correct, level_at_attempt`,
    )
    .get(sessionId, exerciseId, chosenOption, Number(isCorrect), levelAtAttempt)
  return toAttempt(row)
}

module.exports = { insertAttempt }
