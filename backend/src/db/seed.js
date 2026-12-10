const bcrypt = require('bcryptjs')
const { BCRYPT_ROUNDS, ROLES, EXERCISE_STATUS } = require('../utils/constants')
const {
  TEACHER_PASSWORD,
  STUDENT_PASSWORD,
  TEACHERS,
  COURSES,
  STUDENTS,
  TOPICS,
} = require('./seed-data')

// Semilla idempotente: cada función busca por clave natural y solo inserta si no existe.

function hashPassword(plainPassword) {
  return bcrypt.hashSync(plainPassword, BCRYPT_ROUNDS)
}

function findIdBy(db, sql, ...params) {
  const row = db.prepare(sql).get(...params)
  return row ? row.id : null
}

function ensureTeacher(db, teacher) {
  const existingId = findIdBy(db, 'SELECT id FROM users WHERE email = ?', teacher.email)
  if (existingId) return existingId

  const result = db
    .prepare('INSERT INTO users (role, display_name, email, password_hash) VALUES (?, ?, ?, ?)')
    .run(ROLES.TEACHER, teacher.displayName, teacher.email, hashPassword(TEACHER_PASSWORD))
  return Number(result.lastInsertRowid)
}

function ensureCourse(db, name, teacherId) {
  const existingId = findIdBy(
    db,
    'SELECT id FROM courses WHERE teacher_id = ? AND name = ?',
    teacherId,
    name,
  )
  if (existingId) return existingId

  const result = db
    .prepare('INSERT INTO courses (name, teacher_id) VALUES (?, ?)')
    .run(name, teacherId)
  return Number(result.lastInsertRowid)
}

function ensureStudent(db, student, courseId) {
  const existingId = findIdBy(db, 'SELECT id FROM users WHERE username = ?', student.username)
  if (existingId) return existingId

  const result = db
    .prepare(
      'INSERT INTO users (role, display_name, username, password_hash, course_id) VALUES (?, ?, ?, ?, ?)',
    )
    .run(
      ROLES.STUDENT,
      student.displayName,
      student.username,
      hashPassword(STUDENT_PASSWORD),
      courseId,
    )
  return Number(result.lastInsertRowid)
}

function ensureTopic(db, topic) {
  const existingId = findIdBy(
    db,
    'SELECT id FROM topics WHERE subject = ? AND name = ?',
    topic.subject,
    topic.name,
  )
  if (existingId) return existingId

  const result = db
    .prepare('INSERT INTO topics (subject, name) VALUES (?, ?)')
    .run(topic.subject, topic.name)
  return Number(result.lastInsertRowid)
}

function ensureExercises(db, topicId, exercises, authorId) {
  const { count } = db
    .prepare('SELECT COUNT(*) AS count FROM exercises WHERE topic_id = ?')
    .get(topicId)
  const yaTieneEjercicios = count > 0
  if (yaTieneEjercicios) return

  const insert = db.prepare(
    `INSERT INTO exercises
       (topic_id, level, statement, options, correct_option, explanation, status, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
  for (const exercise of exercises) {
    insert.run(
      topicId,
      exercise.level,
      exercise.statement,
      JSON.stringify(exercise.options),
      exercise.correctOption,
      exercise.explanation,
      EXERCISE_STATUS.PUBLISHED,
      authorId,
    )
  }
}

function seedUsersAndCourses(db) {
  const teacherIdByEmail = new Map()
  for (const teacher of TEACHERS) {
    teacherIdByEmail.set(teacher.email, ensureTeacher(db, teacher))
  }

  const courseIdByName = new Map()
  for (const course of COURSES) {
    const teacherId = teacherIdByEmail.get(course.teacherEmail)
    courseIdByName.set(course.name, ensureCourse(db, course.name, teacherId))
  }

  for (const student of STUDENTS) {
    ensureStudent(db, student, courseIdByName.get(student.courseName))
  }
  return teacherIdByEmail
}

function seedTopicsAndExercises(db, teacherIdByEmail) {
  for (const topic of TOPICS) {
    const topicId = ensureTopic(db, topic)
    ensureExercises(db, topicId, topic.exercises, teacherIdByEmail.get(topic.authorEmail))
  }
}

function seedDatabase(db) {
  const seedAll = db.transaction(() => {
    const teacherIdByEmail = seedUsersAndCourses(db)
    seedTopicsAndExercises(db, teacherIdByEmail)
  })
  seedAll()
}

module.exports = { seedDatabase }
