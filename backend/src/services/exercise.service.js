// HU-05: el docente crea, edita, publica y archiva sus ejercicios (RN-02, RN-03, RN-09).
const authService = require('./auth.service')
const exerciseModel = require('../models/exercise.model')
const topicModel = require('../models/topic.model')
const { runInTransaction } = require('../models/transaction.model')
const { EXERCISE_STATUS } = require('../utils/constants')
const { NotFoundError, ForbiddenError, ConflictError } = require('../utils/errors')
const {
  parseValidId,
  validateExercise,
  validateExerciseStatus,
  assertValid,
} = require('../utils/validators')

const EDITABLE_FIELDS = ['topicId', 'level', 'statement', 'options', 'correctOption', 'explanation']
const ALL_TOPICS_MIN_PUBLISHED = 0

// R-08 / RN-09: única puerta a un ejercicio por id. El autor se comprueba en la base.
function findOwnedExercise(teacherId, rawExerciseId) {
  const exercise = exerciseModel.findExerciseById(parseValidId('id', rawExerciseId))
  if (!exercise) throw new NotFoundError('Ejercicio no encontrado')
  const esPropio = exercise.createdBy === teacherId
  if (!esPropio) throw new ForbiddenError()
  return exercise
}

function assertTopicExists(topicId) {
  if (!topicModel.findTopicById(topicId)) throw new NotFoundError('Tema no encontrado')
}

function assertStatus(exercise, expectedStatus, message) {
  const tieneElEstado = exercise.status === expectedStatus
  if (!tieneElEstado) throw new ConflictError(message)
}

// Lista blanca: cualquier otro campo del cuerpo (id, status, createdBy…) se ignora.
function pickEditableFields(input) {
  return Object.fromEntries(
    EDITABLE_FIELDS.filter((field) => input[field] !== undefined).map((field) => [
      field,
      input[field],
    ]),
  )
}

// RN-02 completa. Devuelve el ejercicio listo para guardar, sin espacios en los extremos.
function toValidExercise(input) {
  assertValid(validateExercise(input))
  assertTopicExists(input.topicId)
  return {
    ...input,
    statement: input.statement.trim(),
    explanation: input.explanation.trim(),
    options: input.options.map((option) => option.trim()),
  }
}

// Todos los temas: también los que aún no llegan al mínimo para practicar.
function listTopics() {
  return topicModel.findTopicsWithPublished(ALL_TOPICS_MIN_PUBLISHED)
}

function listExercises(teacherId, { topicId: rawTopicId, status } = {}) {
  const topicId = rawTopicId === undefined ? null : parseValidId('topicId', rawTopicId)
  if (status !== undefined) assertValid(validateExerciseStatus(status))
  if (topicId) assertTopicExists(topicId)
  return exerciseModel.findExercisesByAuthor(teacherId, { topicId, status })
}

function getExercise(teacherId, rawExerciseId) {
  return findOwnedExercise(teacherId, rawExerciseId)
}

function createExercise(teacherId, input = {}) {
  authService.getCurrentUser(teacherId)
  return exerciseModel.insertExercise(toValidExercise(pickEditableFields(input)), teacherId)
}

// Edición parcial: lo que no llega queda como estaba.
function editExercise(teacherId, rawExerciseId, input = {}) {
  return runInTransaction(() => {
    const exercise = findOwnedExercise(teacherId, rawExerciseId)
    assertStatus(
      exercise,
      EXERCISE_STATUS.DRAFT,
      'Solo se puede editar un ejercicio sin publicar',
    )
    const edited = toValidExercise({ ...exercise, ...pickEditableFields(input) })
    return exerciseModel.updateExercise(exercise.id, edited)
  })
}

function publishExercise(teacherId, rawExerciseId) {
  return runInTransaction(() => {
    const exercise = findOwnedExercise(teacherId, rawExerciseId)
    assertStatus(
      exercise,
      EXERCISE_STATUS.DRAFT,
      'Este ejercicio ya fue publicado',
    )
    assertValid(validateExercise(exercise))
    return exerciseModel.updateExerciseStatus(exercise.id, EXERCISE_STATUS.PUBLISHED)
  })
}

function archiveExercise(teacherId, rawExerciseId) {
  return runInTransaction(() => {
    const exercise = findOwnedExercise(teacherId, rawExerciseId)
    assertStatus(
      exercise,
      EXERCISE_STATUS.PUBLISHED,
      'Solo se puede archivar un ejercicio publicado',
    )
    return exerciseModel.updateExerciseStatus(exercise.id, EXERCISE_STATUS.ARCHIVED)
  })
}

module.exports = {
  listTopics,
  listExercises,
  getExercise,
  createExercise,
  editExercise,
  publishExercise,
  archiveExercise,
}
