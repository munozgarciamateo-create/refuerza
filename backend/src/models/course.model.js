const { db } = require('../db')
const { ROLES } = require('../utils/constants')

function findCoursesByTeacher(teacherId) {
  return db
    .prepare(
      `SELECT c.id, c.name, COUNT(u.id) AS student_count
       FROM courses c
       LEFT JOIN users u ON u.course_id = c.id AND u.role = ?
       WHERE c.teacher_id = ?
       GROUP BY c.id
       ORDER BY c.name, c.id`,
    )
    .all(ROLES.STUDENT, teacherId)
    .map((row) => ({ id: row.id, name: row.name, studentCount: row.student_count }))
}

// teacherId es para comprobar el dueño (RN-09).
function findCourseById(id) {
  const row = db.prepare('SELECT id, name, teacher_id FROM courses WHERE id = ?').get(id)
  return row ? { id: row.id, name: row.name, teacherId: row.teacher_id } : null
}

module.exports = { findCoursesByTeacher, findCourseById }
