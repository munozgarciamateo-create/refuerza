// HU-08: observaciones privadas del docente sobre un estudiante de su curso, cifradas (RN-10, R-13).
const config = require('../config')
const observationModel = require('../models/observation.model')
const { findOwnedStudent } = require('./course.service')
const { encryptText, decryptText } = require('../utils/encryption')
const { validateObservationInput, assertValid } = require('../utils/validators')

// Ata cada registro a su estudiante y a su autor: copiado a otro en la base, no se descifra.
function encryptionParams(studentId, teacherId) {
  return { key: config.observationsKey, context: `observation:${studentId}:${teacherId}` }
}

// Lista blanca de la respuesta: nunca salen el texto cifrado, el IV ni la etiqueta.
function toObservation(encrypted, params) {
  return {
    id: encrypted.id,
    text: decryptText(encrypted, params),
    createdAt: encrypted.createdAt,
  }
}

function listObservations(teacherId, rawCourseId, rawStudentId) {
  const student = findOwnedStudent(teacherId, rawCourseId, rawStudentId)
  const params = encryptionParams(student.id, teacherId)
  return observationModel
    .findObservations(student.id, teacherId)
    .map((encrypted) => toObservation(encrypted, params))
}

// La pertenencia (403) se revisa antes que el texto (400).
function createObservation(teacherId, rawCourseId, rawStudentId, input) {
  const student = findOwnedStudent(teacherId, rawCourseId, rawStudentId)
  assertValid(validateObservationInput(input))
  const params = encryptionParams(student.id, teacherId)
  const saved = observationModel.insertObservation({
    studentId: student.id,
    teacherId,
    ...encryptText(input.text.trim(), params),
  })
  return toObservation(saved, params)
}

module.exports = { listObservations, createObservation }
