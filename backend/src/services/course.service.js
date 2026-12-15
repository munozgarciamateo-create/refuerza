// HU-03: el docente ve a sus estudiantes y quién necesita refuerzo (RN-08, RN-09, RN-10).
const courseModel = require('../models/course.model')
const userModel = require('../models/user.model')
const topicModel = require('../models/topic.model')
const sessionModel = require('../models/practiceSession.model')
const { MIN_PUBLISHED_TO_PRACTICE, PROGRESS_STATUS } = require('../utils/constants')
const { NotFoundError, ForbiddenError } = require('../utils/errors')
const { parseValidId, calculateAccuracyPercent } = require('../utils/validators')

// R-08 / RN-09: única puerta a un curso por id. El dueño se comprueba en la base.
function findOwnedCourse(teacherId, courseId) {
  const course = courseModel.findCourseById(courseId)
  if (!course) throw new NotFoundError('Curso no encontrado')
  const esPropio = course.teacherId === teacherId
  if (!esPropio) throw new ForbiddenError()
  return course
}

// R-08: el estudiante tiene que ser de ese curso. R-10: solo salen id y displayName.
function findStudentOfCourse(course, studentId) {
  const student = userModel.findStudentById(studentId)
  if (!student) throw new NotFoundError('Estudiante no encontrado')
  const esDelCurso = student.courseId === course.id
  if (!esDelCurso) throw new ForbiddenError()
  return { id: student.id, displayName: student.displayName }
}

// R-08: única puerta a un estudiante desde el panel, con los ids tal como llegan en la URL.
function findOwnedStudent(teacherId, rawCourseId, rawStudentId) {
  const courseId = parseValidId('id', rawCourseId)
  const studentId = parseValidId('studentId', rawStudentId)
  return findStudentOfCourse(findOwnedCourse(teacherId, courseId), studentId)
}

function findTopicOrFail(topicId) {
  const topic = topicModel.findTopicById(topicId)
  if (!topic) throw new NotFoundError('Tema no encontrado')
  return topic
}

function emptyTopicProgress(topic) {
  return {
    topicId: topic.id,
    topicName: topic.name,
    status: PROGRESS_STATUS.NO_PRACTICE,
    lastAccuracyPercent: null,
    lastLevel: null,
    completedSessions: 0,
    lastPracticeAt: null,
  }
}

// `result` es la última práctica completada del tema: de ella salen el estado, el % y el nivel.
function toTopicProgress(result) {
  return {
    topicId: result.topicId,
    topicName: result.topicName,
    status: result.needsReinforcement ? PROGRESS_STATUS.NEEDS_REINFORCEMENT : PROGRESS_STATUS.OK,
    lastAccuracyPercent: calculateAccuracyPercent(result.correctCount, result.answeredCount),
    lastLevel: result.finalLevel,
    completedSessions: result.completedSessions,
    lastPracticeAt: result.completedAt,
  }
}

// Los temas pedidos, con o sin práctica.
function buildTopics(topics, results) {
  const resultByTopic = new Map(results.map((result) => [result.topicId, result]))
  return topics.map((topic) => {
    const result = resultByTopic.get(topic.id)
    return result ? toTopicProgress(result) : emptyTopicProgress(topic)
  })
}

// Temas que ya no se pueden practicar (se archivaron ejercicios) pero que el estudiante practicó.
function buildRetiredTopics(topics, results) {
  const listedIds = new Set(topics.map((topic) => topic.id))
  return results.filter((result) => !listedIds.has(result.topicId)).map(toTopicProgress)
}

function buildStudentProgress(student, topics) {
  const needsReinforcement = topics.some(
    (topic) => topic.status === PROGRESS_STATUS.NEEDS_REINFORCEMENT,
  )
  return { id: student.id, displayName: student.displayName, needsReinforcement, topics }
}

// El orden por nombre viene de la base; sort es estable y lo conserva dentro de cada grupo.
function sortByReinforcement(students) {
  return students.sort((a, b) => Number(b.needsReinforcement) - Number(a.needsReinforcement))
}

function listCourses(teacherId) {
  return courseModel.findCoursesByTeacher(teacherId)
}

function getCourseProgress(teacherId, rawCourseId, { topicId: rawTopicId } = {}) {
  const courseId = parseValidId('id', rawCourseId)
  const topicId = rawTopicId === undefined ? null : parseValidId('topicId', rawTopicId)
  const course = findOwnedCourse(teacherId, courseId)

  const topics = topicId
    ? [findTopicOrFail(topicId)]
    : topicModel.findTopicsWithPublished(MIN_PUBLISHED_TO_PRACTICE)
  const results = sessionModel.findLatestResultsByCourse(course.id)

  const students = userModel.findStudentsByCourse(course.id).map((student) => {
    const ownResults = results.filter((result) => result.studentId === student.id)
    const retiredTopics = topicId ? [] : buildRetiredTopics(topics, ownResults)
    return buildStudentProgress(student, [...buildTopics(topics, ownResults), ...retiredTopics])
  })
  return { courseId: course.id, students: sortByReinforcement(students) }
}

// R-10: lista blanca del resumen de una práctica; sin preguntas ni respuestas.
function toPracticeSummary(session) {
  return {
    id: session.id,
    topicId: session.topicId,
    topicName: session.topicName,
    status: session.status,
    answeredCount: session.answeredCount,
    correctCount: session.correctCount,
    total: session.total,
    accuracyPercent: calculateAccuracyPercent(session.correctCount, session.answeredCount),
    finalLevel: session.finalLevel,
    needsReinforcement: session.needsReinforcement,
    startedAt: session.startedAt,
    completedAt: session.completedAt,
  }
}

function getStudentPractices(teacherId, rawCourseId, rawStudentId) {
  const student = findOwnedStudent(teacherId, rawCourseId, rawStudentId)
  const sessions = sessionModel.findSessionsByStudent(student.id).map(toPracticeSummary)
  return { student, sessions }
}

module.exports = {
  findOwnedCourse,
  findOwnedStudent,
  listCourses,
  getCourseProgress,
  getStudentPractices,
}
