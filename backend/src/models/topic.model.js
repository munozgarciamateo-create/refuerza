const { db } = require('../db')
const { EXERCISE_STATUS } = require('../utils/constants')

function toTopic(row) {
  return { id: row.id, subject: row.subject, name: row.name, publishedCount: row.published_count }
}

// Con minPublished = 0 devuelve todos los temas, también los que no tienen ejercicios.
function findTopicsWithPublished(minPublished) {
  return db
    .prepare(
      `SELECT t.id, t.subject, t.name, COUNT(e.id) AS published_count
       FROM topics t
       LEFT JOIN exercises e ON e.topic_id = t.id AND e.status = ?
       GROUP BY t.id
       HAVING COUNT(e.id) >= ?
       ORDER BY t.subject, t.name`,
    )
    .all(EXERCISE_STATUS.PUBLISHED, minPublished)
    .map(toTopic)
}

function findTopicById(id) {
  const row = db
    .prepare(
      `SELECT t.id, t.subject, t.name, COUNT(e.id) AS published_count
       FROM topics t
       LEFT JOIN exercises e ON e.topic_id = t.id AND e.status = ?
       WHERE t.id = ?
       GROUP BY t.id`,
    )
    .get(EXERCISE_STATUS.PUBLISHED, id)
  return row ? toTopic(row) : null
}

module.exports = { findTopicsWithPublished, findTopicById }
