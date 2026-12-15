// HU-02: práctica con retroalimentación inmediata (RN-04, RN-05, RN-06, RN-08, RN-09).
// HU-04: el nivel se adapta después de cada respuesta (RN-07, difficulty.service.js).
const authService = require('./auth.service')
const { adaptDifficulty } = require('./difficulty.service')
const topicModel = require('../models/topic.model')
const exerciseModel = require('../models/exercise.model')
const attemptModel = require('../models/attempt.model')
const sessionModel = require('../models/practiceSession.model')
const { runInTransaction, isUniqueViolation } = require('../models/transaction.model')
const {
  MIN_LEVEL,
  MIN_PUBLISHED_TO_PRACTICE,
  PRACTICE_SESSION_SIZE,
  SESSION_STATUS,
} = require('../utils/constants')
const { NotFoundError, ForbiddenError, ConflictError } = require('../utils/errors')
const {
  parseValidId,
  validateId,
  validateAnswerInput,
  assertValid,
  needsReinforcement,
} = require('../utils/validators')

const SESSION_FINISHED_MESSAGE = 'Esta práctica ya terminó'
const NOT_CURRENT_QUESTION_MESSAGE = 'Esa no es tu pregunta actual o ya la respondiste'

// R-08 / RN-09: única puerta a una sesión por id. El dueño se comprueba en la base.
function findOwnedSession(studentId, rawSessionId) {
  const session = sessionModel.findSessionById(parseValidId('id', rawSessionId))
  if (!session) throw new NotFoundError('Práctica no encontrada')
  const esPropia = session.studentId === studentId
  if (!esPropia) throw new ForbiddenError()
  return session
}

function assertInProgress(session) {
  const estaEnCurso = session.status === SESSION_STATUS.IN_PROGRESS
  if (!estaEnCurso) throw new ConflictError(SESSION_FINISHED_MESSAGE)
}

function findTopicOrFail(topicId) {
  const topic = topicModel.findTopicById(topicId)
  if (!topic) throw new NotFoundError('Tema no encontrado')
  return topic
}

function assertNoSessionInProgress(studentId, topicId) {
  const sessionId = sessionModel.findInProgressSessionId(studentId, topicId)
  if (sessionId) {
    throw new ConflictError('Ya tienes una práctica en curso de este tema', { sessionId })
  }
}

function assertPracticable(topic) {
  const esPracticable = topic.publishedCount >= MIN_PUBLISHED_TO_PRACTICE
  if (!esPracticable) throw new ConflictError('Este tema todavía no tiene ejercicios suficientes')
}

// RN-04. El total se fija aquí: es el número real de preguntas que va a responder.
function startSession(studentId, input = {}) {
  assertValid(validateId('topicId', input.topicId))
  return runInTransaction(() => {
    authService.getCurrentUser(studentId)
    const topic = findTopicOrFail(input.topicId)
    assertNoSessionInProgress(studentId, topic.id)
    assertPracticable(topic)
    return sessionModel.insertSession({
      studentId,
      topicId: topic.id,
      level: sessionModel.findLastFinalLevel(studentId, topic.id) ?? MIN_LEVEL,
      total: Math.min(PRACTICE_SESSION_SIZE, topic.publishedCount),
    })
  })
}

function finishSession({ id, correctCount, answeredCount }) {
  sessionModel.completeSession(id, needsReinforcement(correctCount, answeredCount))
}

function pickNextExerciseId(session) {
  return exerciseModel.pickUnusedExerciseId({
    topicId: session.topicId,
    sessionId: session.id,
    level: session.currentLevel,
  })
}

// Devuelve la pregunta pendiente o entrega una nueva; null si ya no quedan ejercicios.
function resolvePendingExerciseId(session) {
  const pendingId = sessionModel.findPendingExerciseId(session.id)
  if (pendingId) return pendingId
  const nextId = pickNextExerciseId(session)
  if (nextId) sessionModel.setPendingExercise(session.id, nextId)
  return nextId
}

function buildQuestion(session, exerciseId) {
  return {
    ...exerciseModel.findQuestionById(exerciseId),
    number: session.answeredCount + 1,
    total: session.total,
  }
}

// RN-05. El 409 por falta de ejercicios se lanza fuera de la transacción para no deshacer el cierre.
function getNextQuestion(studentId, rawSessionId) {
  const question = runInTransaction(() => {
    const session = findOwnedSession(studentId, rawSessionId)
    assertInProgress(session)
    const exerciseId = resolvePendingExerciseId(session)
    if (exerciseId) return buildQuestion(session, exerciseId)
    finishSession(session)
    return null
  })
  if (!question) throw new ConflictError(SESSION_FINISHED_MESSAGE)
  return question
}

function assertIsPendingQuestion(sessionId, exerciseId) {
  const esLaPendiente = sessionModel.findPendingExerciseId(sessionId) === exerciseId
  if (esLaPendiente) return
  if (exerciseModel.exerciseExists(exerciseId)) {
    throw new ConflictError(NOT_CURRENT_QUESTION_MESSAGE)
  }
  throw new NotFoundError('Ejercicio no encontrado')
}

// Segunda barrera de RN-06: si UNIQUE(session_id, exercise_id) salta, es un 409 y no un 500.
function saveAttempt(attempt) {
  try {
    return attemptModel.insertAttempt(attempt)
  } catch (err) {
    if (isUniqueViolation(err)) throw new ConflictError(NOT_CURRENT_QUESTION_MESSAGE)
    throw err
  }
}

// RN-07: cuenta toda respuesta, también la de una pregunta de otro nivel (RN-05) y la última.
function recordAdaptedAnswer(session, isCorrect) {
  const state = { level: session.currentLevel, ...sessionModel.findStreaks(session.id) }
  sessionModel.recordAnswer(session.id, isCorrect, adaptDifficulty(state, isCorrect))
}

// RN-08: termina al llegar a su total o si ya no quedan ejercicios (p. ej. se archivaron).
function finishIfDone(session) {
  const llegoAlTotal = session.answeredCount >= session.total
  const estaTerminada = llegoAlTotal || pickNextExerciseId(session) === null
  if (estaTerminada) finishSession(session)
}

// RN-06: corrige y guarda la respuesta a la pregunta pendiente, todo o nada.
function answerQuestion(studentId, rawSessionId, input) {
  return runInTransaction(() => {
    const session = findOwnedSession(studentId, rawSessionId)
    assertValid(validateAnswerInput(input))
    assertInProgress(session)
    const { exerciseId, chosenOption } = input
    assertIsPendingQuestion(session.id, exerciseId)

    const { correctOption, explanation } = exerciseModel.findAnswerKeyById(exerciseId)
    const { isCorrect } = saveAttempt({
      sessionId: session.id,
      exerciseId,
      chosenOption,
      isCorrect: chosenOption === correctOption,
      levelAtAttempt: session.currentLevel,
    })
    recordAdaptedAnswer(session, isCorrect)
    finishIfDone(sessionModel.findSessionById(session.id))

    return {
      isCorrect,
      correctOption,
      explanation,
      session: sessionModel.findSessionById(session.id),
    }
  })
}

function getSession(studentId, rawSessionId) {
  return findOwnedSession(studentId, rawSessionId)
}

function listSessions(studentId, { topicId } = {}) {
  const topicFilter = topicId === undefined ? null : parseValidId('topicId', topicId)
  return sessionModel.findSessionsByStudent(studentId, topicFilter)
}

module.exports = { startSession, getNextQuestion, answerQuestion, getSession, listSessions }
