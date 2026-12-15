// Validadores y cálculos puros del dominio (docs/dominio.md §3–§5).
// Sin Express ni base de datos: reciben valores y devuelven valores.

const {
  MIN_LEVEL,
  MAX_LEVEL,
  OPTIONS_PER_EXERCISE,
  REINFORCEMENT_THRESHOLD_PERCENT,
  EXERCISE_TEXT_MIN_LENGTH,
  EXERCISE_TEXT_MAX_LENGTH,
  EXPLANATION_MAX_LENGTH,
  OPTION_MAX_LENGTH,
  EXERCISE_STATUS,
  OBSERVATION_MIN_LENGTH,
  OBSERVATION_MAX_LENGTH,
  USERNAME_PATTERN,
  USERNAME_MIN_LENGTH,
  USERNAME_MAX_LENGTH,
  DISPLAY_NAME_MIN_LENGTH,
  DISPLAY_NAME_MAX_LENGTH,
  STUDENT_DISPLAY_NAME_PATTERN,
  MIN_PASSWORD_LENGTH,
  MAX_PASSWORD_BYTES,
  PERCENT_SCALE,
} = require('./constants')
const { ValidationError } = require('./errors')

const LAST_OPTION_INDEX = OPTIONS_PER_EXERCISE - 1
const INVALID_ID_MESSAGE = 'Debe ser un identificador válido'
const DIGITS_PATTERN = /^\d+$/
const OPTION_RANGE_MESSAGE = `Debe estar entre 0 y ${LAST_OPTION_INDEX}`
const lengthMessage = (min, max) => `Debe tener entre ${min} y ${max} caracteres`
const STATEMENT_LENGTH_MESSAGE = lengthMessage(EXERCISE_TEXT_MIN_LENGTH, EXERCISE_TEXT_MAX_LENGTH)
const EXPLANATION_LENGTH_MESSAGE = lengthMessage(EXERCISE_TEXT_MIN_LENGTH, EXPLANATION_MAX_LENGTH)
const EXERCISE_STATUS_VALUES = Object.values(EXERCISE_STATUS)
const STUDENT_NAME_MESSAGE = `Debe ser el nombre y la inicial del apellido, como "Carla R." (máximo ${DISPLAY_NAME_MAX_LENGTH} caracteres)`
const USERNAME_MESSAGE = `Debe tener entre ${USERNAME_MIN_LENGTH} y ${USERNAME_MAX_LENGTH} caracteres: minúsculas sin tilde, números, punto o guion bajo`
const PASSWORD_MESSAGE = `Debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres y como máximo ${MAX_PASSWORD_BYTES} bytes`
const OBSERVATION_LENGTH_MESSAGE = lengthMessage(OBSERVATION_MIN_LENGTH, OBSERVATION_MAX_LENGTH)

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0
}

function hasLengthBetween(value, min, max) {
  if (typeof value !== 'string') return false
  const { length } = value.trim()
  return length >= min && length <= max
}

function isPositiveInteger(value) {
  return Number.isInteger(value) && value > 0
}

// Id que llega en la URL (texto): solo dígitos y mayor que 0. Cualquier otra cosa → null.
function parseId(value) {
  const esTextoONumero = typeof value === 'string' || typeof value === 'number'
  if (!esTextoONumero || !DIGITS_PATTERN.test(value)) return null
  const id = Number(value)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

function validateId(field, value) {
  return isPositiveInteger(value) ? [] : [{ field, message: INVALID_ID_MESSAGE }]
}

function isValidOptionIndex(value) {
  return Number.isInteger(value) && value >= 0 && value <= LAST_OPTION_INDEX
}

function isValidLevel(value) {
  return Number.isInteger(value) && value >= MIN_LEVEL && value <= MAX_LEVEL
}

function isValidStatement(value) {
  return hasLengthBetween(value, EXERCISE_TEXT_MIN_LENGTH, EXERCISE_TEXT_MAX_LENGTH)
}

function isValidExplanation(value) {
  return hasLengthBetween(value, EXERCISE_TEXT_MIN_LENGTH, EXPLANATION_MAX_LENGTH)
}

// Devuelve el mensaje del primer problema de las opciones, o null si son válidas.
function findOptionsProblem(options) {
  if (!Array.isArray(options) || options.length !== OPTIONS_PER_EXERCISE) {
    return `Debe tener exactamente ${OPTIONS_PER_EXERCISE} opciones`
  }
  if (!options.every(isNonEmptyString)) return 'Ninguna opción puede estar vacía'
  const tienenLargoValido = options.every((option) => option.trim().length <= OPTION_MAX_LENGTH)
  if (!tienenLargoValido) return `Cada opción puede tener hasta ${OPTION_MAX_LENGTH} caracteres`
  const distinctCount = new Set(options.map((option) => option.trim())).size
  if (distinctCount !== options.length) return 'Las opciones no pueden repetirse'
  return null
}

// RN-02 (parte pura). La existencia del tema (404) la verifica el servicio.
function validateExercise(input = {}) {
  const details = []
  const addDetail = (field, message) => details.push({ field, message })

  if (!isPositiveInteger(input.topicId)) addDetail('topicId', INVALID_ID_MESSAGE)
  if (!isValidLevel(input.level)) addDetail('level', `Debe estar entre ${MIN_LEVEL} y ${MAX_LEVEL}`)
  if (!isValidStatement(input.statement)) addDetail('statement', STATEMENT_LENGTH_MESSAGE)
  if (!isValidExplanation(input.explanation)) addDetail('explanation', EXPLANATION_LENGTH_MESSAGE)

  const optionsProblem = findOptionsProblem(input.options)
  if (optionsProblem) addDetail('options', optionsProblem)
  if (!isValidOptionIndex(input.correctOption)) addDetail('correctOption', OPTION_RANGE_MESSAGE)

  return details
}

// HU-05: filtro de la lista de ejercicios.
function validateExerciseStatus(value) {
  if (EXERCISE_STATUS_VALUES.includes(value)) return []
  return [{ field: 'status', message: `Debe ser uno de: ${EXERCISE_STATUS_VALUES.join(', ')}` }]
}

// RN-06: la opción elegida debe ser un índice válido.
function validateChosenOption(value) {
  return isValidOptionIndex(value) ? [] : [{ field: 'chosenOption', message: OPTION_RANGE_MESSAGE }]
}

function validateAnswerInput(input = {}) {
  return [...validateId('exerciseId', input.exerciseId), ...validateChosenOption(input.chosenOption)]
}

// HU-08: el largo se mide sin los espacios de los extremos, que no se guardan.
function validateObservationInput(input = {}) {
  const esValida = hasLengthBetween(input.text, OBSERVATION_MIN_LENGTH, OBSERVATION_MAX_LENGTH)
  return esValida ? [] : [{ field: 'text', message: OBSERVATION_LENGTH_MESSAGE }]
}

// RN-01 / §3: 4–20 caracteres [a-z0-9._].
function isValidUsername(value) {
  return typeof value === 'string' && USERNAME_PATTERN.test(value)
}

// RN-01: de un estudiante solo se guarda el nombre y la inicial del apellido.
function isValidStudentName(value) {
  const tieneLargoValido = hasLengthBetween(value, DISPLAY_NAME_MIN_LENGTH, DISPLAY_NAME_MAX_LENGTH)
  return tieneLargoValido && STUDENT_DISPLAY_NAME_PATTERN.test(value.trim())
}

// Solo espacios no sirve: el login la rechazaría.
function isValidPassword(value) {
  if (!isNonEmptyString(value)) return false
  return value.length >= MIN_PASSWORD_LENGTH && Buffer.byteLength(value) <= MAX_PASSWORD_BYTES
}

// HU-06: los mensajes nunca repiten el valor recibido.
function validateStudentInput(input = {}) {
  const details = []
  if (!isValidStudentName(input.displayName)) {
    details.push({ field: 'displayName', message: STUDENT_NAME_MESSAGE })
  }
  if (!isValidUsername(input.username)) {
    details.push({ field: 'username', message: USERNAME_MESSAGE })
  }
  if (!isValidPassword(input.password)) {
    details.push({ field: 'password', message: PASSWORD_MESSAGE })
  }
  return details
}

// HU-06: el correo de un docente se guarda en minúsculas, igual que lo compara el login.
function normalizeEmail(email) {
  return email.trim().toLowerCase()
}

// HU-01: el login es un email (docente) o un username (estudiante). Ambos se comparan en
// minúsculas (los usernames ya son [a-z0-9._]). Un valor que no es texto queda como ''.
function normalizeLogin(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

function validateLoginInput(input = {}) {
  const details = []
  if (!isNonEmptyString(input.login)) details.push({ field: 'login', message: 'Es obligatorio' })
  if (!isNonEmptyString(input.password)) details.push({ field: 'password', message: 'Es obligatoria' })
  return details
}

function assertValid(details) {
  if (details.length > 0) throw new ValidationError('Datos inválidos', details)
}

// Id de la URL ya convertido a número; si no es válido, 400 con el nombre del campo.
function parseValidId(field, value) {
  const id = parseId(value)
  assertValid(validateId(field, id))
  return id
}

// Solo para mostrar. Sin respuestas no hay porcentaje: null (nunca NaN ni división por cero).
function calculateAccuracyPercent(correctCount, answeredCount) {
  if (answeredCount === 0) return null
  return Math.round((correctCount * PERCENT_SCALE) / answeredCount)
}

// RN-08 sobre la proporción real (sin redondear), con aritmética entera exacta:
// 119/200 = 59,5 % se muestra como 60 pero SÍ necesita refuerzo.
function needsReinforcement(correctCount, answeredCount) {
  if (answeredCount === 0) return null
  return correctCount * PERCENT_SCALE < REINFORCEMENT_THRESHOLD_PERCENT * answeredCount
}

function clampLevel(level) {
  return Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, level))
}

module.exports = {
  parseId,
  parseValidId,
  validateId,
  isValidOptionIndex,
  isValidLevel,
  validateExercise,
  validateExerciseStatus,
  validateChosenOption,
  validateAnswerInput,
  validateObservationInput,
  isValidUsername,
  isValidStudentName,
  isValidPassword,
  validateStudentInput,
  normalizeEmail,
  normalizeLogin,
  validateLoginInput,
  assertValid,
  calculateAccuracyPercent,
  needsReinforcement,
  clampLevel,
}
