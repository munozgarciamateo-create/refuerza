const { db } = require('../db')
const { SESSION_STATUS } = require('../utils/constants')

// Columnas de Session (docs/api.md). Las fechas salen en ISO 8601 UTC.
const SELECT_SESSION = `
  SELECT s.id, s.student_id, s.topic_id, t.name AS topic_name, s.status, s.current_level,
         s.answered_count, s.correct_count, s.total_questions, s.final_level, s.needs_reinforcement,
         strftime('%Y-%m-%dT%H:%M:%fZ', s.started_at)   AS started_at,
         strftime('%Y-%m-%dT%H:%M:%fZ', s.completed_at) AS completed_at
  FROM practice_sessions s
  JOIN topics t ON t.id = s.topic_id`

function toNullableBoolean(value) {
  return value === null ? null : Boolean(value)
}

function toSession(row) {
  return {
    id: row.id,
    studentId: row.student_id,
    topicId: row.topic_id,
    topicName: row.topic_name,
    status: row.status,
    currentLevel: row.current_level,
    answeredCount: row.answered_count,
    correctCount: row.correct_count,
    total: row.total_questions,
    finalLevel: row.final_level,
    needsReinforcement: toNullableBoolean(row.needs_reinforcement),
    startedAt: row.started_at,
    completedAt: row.completed_at,
  }
}

function findSessionById(id) {
  const row = db.prepare(`${SELECT_SESSION} WHERE s.id = ?`).get(id)
  return row ? toSession(row) : null
}

// topicId null = todos los temas. De la más reciente a la más antigua.
function findSessionsByStudent(studentId, topicId = null) {
  return db
    .prepare(
      `${SELECT_SESSION}
       WHERE s.student_id = ? AND (? IS NULL OR s.topic_id = ?)
       ORDER BY s.started_at DESC, s.id DESC`,
    )
    .all(studentId, topicId, topicId)
    .map(toSession)
}

function findInProgressSessionId(studentId, topicId) {
  const row = db
    .prepare('SELECT id FROM practice_sessions WHERE student_id = ? AND topic_id = ? AND status = ?')
    .get(studentId, topicId, SESSION_STATUS.IN_PROGRESS)
  return row ? row.id : null
}

function findLastFinalLevel(studentId, topicId) {
  const row = db
    .prepare(
      `SELECT final_level FROM practice_sessions
       WHERE student_id = ? AND topic_id = ? AND status = ?
       ORDER BY completed_at DESC, id DESC
       LIMIT 1`,
    )
    .get(studentId, topicId, SESSION_STATUS.COMPLETED)
  return row ? row.final_level : null
}

function toLatestResult(row) {
  return {
    studentId: row.student_id,
    topicId: row.topic_id,
    topicName: row.topic_name,
    correctCount: row.correct_count,
    answeredCount: row.answered_count,
    finalLevel: row.final_level,
    needsReinforcement: Boolean(row.needs_reinforcement),
    completedAt: row.completed_at,
    completedSessions: row.completed_sessions,
  }
}

// HU-03: última práctica completada de cada estudiante del curso en cada tema, y cuántas completó.
// Las que se cerraron sin respuestas no cuentan: no dicen nada del desempeño.
function findLatestResultsByCourse(courseId) {
  return db
    .prepare(
      `WITH ranked AS (
         SELECT s.*,
                ROW_NUMBER() OVER (
                  PARTITION BY s.student_id, s.topic_id ORDER BY s.completed_at DESC, s.id DESC
                ) AS position,
                COUNT(*) OVER (PARTITION BY s.student_id, s.topic_id) AS completed_sessions
         FROM practice_sessions s
         JOIN users u ON u.id = s.student_id
         WHERE u.course_id = ? AND s.status = ? AND s.answered_count > 0
       )
       SELECT r.student_id, r.topic_id, t.name AS topic_name, r.correct_count, r.answered_count,
              r.final_level, r.needs_reinforcement, r.completed_sessions,
              strftime('%Y-%m-%dT%H:%M:%fZ', r.completed_at) AS completed_at
       FROM ranked r
       JOIN topics t ON t.id = r.topic_id
       WHERE r.position = 1
       ORDER BY t.subject, t.name`,
    )
    .all(courseId, SESSION_STATUS.COMPLETED)
    .map(toLatestResult)
}

function insertSession({ studentId, topicId, level, total }) {
  const result = db
    .prepare(
      `INSERT INTO practice_sessions (student_id, topic_id, current_level, total_questions)
       VALUES (?, ?, ?, ?)`,
    )
    .run(studentId, topicId, level, total)
  return findSessionById(Number(result.lastInsertRowid))
}

// La pregunta pendiente es un dato interno: no forma parte de Session.
function findPendingExerciseId(sessionId) {
  const row = db
    .prepare('SELECT current_exercise_id FROM practice_sessions WHERE id = ?')
    .get(sessionId)
  return row ? row.current_exercise_id : null
}

function setPendingExercise(sessionId, exerciseId) {
  db.prepare('UPDATE practice_sessions SET current_exercise_id = ? WHERE id = ?').run(
    exerciseId,
    sessionId,
  )
}

// Las rachas (RN-07) también son internas: no forman parte de Session.
function findStreaks(sessionId) {
  const row = db
    .prepare('SELECT correct_streak, wrong_streak FROM practice_sessions WHERE id = ?')
    .get(sessionId)
  return row ? { correctStreak: row.correct_streak, wrongStreak: row.wrong_streak } : null
}

// difficulty: nivel y rachas que quedan después de esta respuesta (RN-07).
function recordAnswer(sessionId, esCorrecta, difficulty) {
  db.prepare(
    `UPDATE practice_sessions
     SET answered_count = answered_count + 1,
         correct_count = correct_count + ?,
         current_level = ?,
         correct_streak = ?,
         wrong_streak = ?,
         current_exercise_id = NULL
     WHERE id = ?`,
  ).run(
    Number(esCorrecta),
    difficulty.level,
    difficulty.correctStreak,
    difficulty.wrongStreak,
    sessionId,
  )
}

// necesitaRefuerzo: true, false o null (sin respuestas).
function completeSession(sessionId, necesitaRefuerzo) {
  db.prepare(
    `UPDATE practice_sessions
     SET status = ?, final_level = current_level, needs_reinforcement = ?,
         current_exercise_id = NULL, completed_at = datetime('now')
     WHERE id = ?`,
  ).run(
    SESSION_STATUS.COMPLETED,
    necesitaRefuerzo === null ? null : Number(necesitaRefuerzo),
    sessionId,
  )
}

module.exports = {
  findSessionById,
  findSessionsByStudent,
  findInProgressSessionId,
  findLastFinalLevel,
  findLatestResultsByCourse,
  insertSession,
  findPendingExerciseId,
  setPendingExercise,
  findStreaks,
  recordAnswer,
  completeSession,
}
