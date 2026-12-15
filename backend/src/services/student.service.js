// HU-06 y HU-09: el docente crea cuentas de estudiantes y reinicia sus contraseñas (RN-01, RN-09).
const crypto = require('node:crypto')
const bcrypt = require('bcryptjs')
const userModel = require('../models/user.model')
const { isUniqueViolation } = require('../models/transaction.model')
const { findOwnedCourse, findStudentOfCourse } = require('./course.service')
const {
  BCRYPT_ROUNDS,
  TEMP_PASSWORD_LENGTH,
  UNAMBIGUOUS_CHARACTERS,
} = require('../utils/constants')
const { ConflictError } = require('../utils/errors')
const { parseValidId, validateStudentInput, assertValid } = require('../utils/validators')

const DUPLICATE_ACCOUNT_MESSAGE = 'Ese nombre de usuario ya existe'

// Sin consulta previa: UNIQUE decide, también si dos altas llegan a la vez.
function insertStudentOrFail(student) {
  try {
    return userModel.insertStudent(student)
  } catch (err) {
    if (isUniqueViolation(err)) throw new ConflictError(DUPLICATE_ACCOUNT_MESSAGE)
    throw err
  }
}

// R-08: el dueño del curso se comprueba antes de revisar los datos.
async function createStudent(teacherId, rawCourseId, input = {}) {
  const course = findOwnedCourse(teacherId, parseValidId('id', rawCourseId))
  assertValid(validateStudentInput(input))
  const studentId = insertStudentOrFail({
    displayName: input.displayName.trim(),
    username: input.username,
    passwordHash: await bcrypt.hash(input.password, BCRYPT_ROUNDS),
    courseId: course.id,
  })
  return userModel.findPublicUserById(studentId)
}

// crypto.randomInt: azar criptográfico y sin sesgo (nunca Math.random para una contraseña).
function generateTemporaryPassword() {
  const randomChar = () => UNAMBIGUOUS_CHARACTERS[crypto.randomInt(UNAMBIGUOUS_CHARACTERS.length)]
  return Array.from({ length: TEMP_PASSWORD_LENGTH }, randomChar).join('')
}

// Devuelve la contraseña temporal en claro esta única vez: en la base solo queda su hash.
async function resetPassword(teacherId, rawCourseId, rawStudentId) {
  const courseId = parseValidId('id', rawCourseId)
  const studentId = parseValidId('studentId', rawStudentId)
  const student = findStudentOfCourse(findOwnedCourse(teacherId, courseId), studentId)
  const temporaryPassword = generateTemporaryPassword()
  userModel.updateStudentPassword(student.id, await bcrypt.hash(temporaryPassword, BCRYPT_ROUNDS))
  return temporaryPassword
}

module.exports = { createStudent, resetPassword }
