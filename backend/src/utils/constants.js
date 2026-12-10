// Constantes de negocio (docs/dominio.md §4). Prohibido escribir estos números sueltos en la lógica.

const MIN_LEVEL = 1
const MAX_LEVEL = 3
const OPTIONS_PER_EXERCISE = 4
const PRACTICE_SESSION_SIZE = 10
const MIN_PUBLISHED_TO_PRACTICE = 5
const STREAK_TO_LEVEL_UP = 3
const STREAK_TO_LEVEL_DOWN = 2
const REINFORCEMENT_THRESHOLD_PERCENT = 60
const MIN_PASSWORD_LENGTH = 8
const BCRYPT_ROUNDS = 10
const DISPLAY_NAME_MIN_LENGTH = 2
const DISPLAY_NAME_MAX_LENGTH = 40

const SUBJECTS = Object.freeze({ MATH: 'math', READING: 'reading', SCIENCE: 'science' })
const ROLES = Object.freeze({ TEACHER: 'teacher', STUDENT: 'student' })
const EXERCISE_STATUS = Object.freeze({
  DRAFT: 'draft',
  PUBLISHED: 'published',
  ARCHIVED: 'archived',
})
const SESSION_STATUS = Object.freeze({ IN_PROGRESS: 'in_progress', COMPLETED: 'completed' })

module.exports = {
  MIN_LEVEL,
  MAX_LEVEL,
  OPTIONS_PER_EXERCISE,
  PRACTICE_SESSION_SIZE,
  MIN_PUBLISHED_TO_PRACTICE,
  STREAK_TO_LEVEL_UP,
  STREAK_TO_LEVEL_DOWN,
  REINFORCEMENT_THRESHOLD_PERCENT,
  MIN_PASSWORD_LENGTH,
  BCRYPT_ROUNDS,
  DISPLAY_NAME_MIN_LENGTH,
  DISPLAY_NAME_MAX_LENGTH,
  SUBJECTS,
  ROLES,
  EXERCISE_STATUS,
  SESSION_STATUS,
}
