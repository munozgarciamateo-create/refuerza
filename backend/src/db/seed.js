const bcrypt = require('bcryptjs')
const { BCRYPT_ROUNDS, ROLES, EXERCISE_STATUS } = require('../utils/constants')
const { normalizeEmail } = require('../utils/validators')
const { TEACHERS, COURSES, STUDENTS, TOPICS } = require('./seed-data')

// Semilla idempotente: cada función busca por clave natural y solo inserta si no existe.

function hashPassword(plainPassword) {
  return bcrypt.hashSync(plainPassword, BCRYPT_ROUNDS)
}

function findIdBy(db, sql, ...params) {
  const row = db.prepare(sql).get(...params)
  return row ? row.id : null
}

function ensureTeacher(db, teacher, plainPassword) {
  const email = normalizeEmail(teacher.email)
  const existingId = findIdBy(db, 'SELECT id FROM users WHERE email = ?', email)
  if (existingId) return existingId

  const result = db
    .prepare('INSERT INTO users (role, display_name, email, password_hash) VALUES (?, ?, ?, ?)')
    .run(ROLES.TEACHER, teacher.displayName, email, hashPassword(plainPassword))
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

function ensureStudent(db, student, courseId, plainPassword) {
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
      hashPassword(plainPassword),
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

function seedUsersAndCourses(db, passwords) {
  const teacherIdByEmail = new Map()
  for (const teacher of TEACHERS) {
    teacherIdByEmail.set(normalizeEmail(teacher.email), ensureTeacher(db, teacher, passwords.teacher))
  }

  const courseIdByName = new Map()
  for (const course of COURSES) {
    const teacherId = teacherIdByEmail.get(normalizeEmail(course.teacherEmail))
    courseIdByName.set(course.name, ensureCourse(db, course.name, teacherId))
  }

  for (const student of STUDENTS) {
    ensureStudent(db, student, courseIdByName.get(student.courseName), passwords.student)
  }
  return teacherIdByEmail
}

function seedTopicsAndExercises(db, teacherIdByEmail) {
  for (const topic of TOPICS) {
    const topicId = ensureTopic(db, topic)
    const authorId = teacherIdByEmail.get(normalizeEmail(topic.authorEmail))
    ensureExercises(db, topicId, topic.exercises, authorId)
  }
}

// passwords: { teacher, student } en texto plano, provenientes del entorno (config.seedPasswords).
function seedDatabase(db, passwords) {
  const seedAll = db.transaction(() => {
    const teacherIdByEmail = seedUsersAndCourses(db, passwords)
    seedTopicsAndExercises(db, teacherIdByEmail)
  })
  seedAll()
}

module.exports = { seedDatabase }
