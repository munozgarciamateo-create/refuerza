import {
  DISPLAY_NAME_MAX_LENGTH,
  MAX_PASSWORD_BYTES,
  MESSAGES,
  MIN_PASSWORD_LENGTH,
  STUDENT_DISPLAY_NAME_PATTERN,
  USERNAME_PATTERN,
} from './constants.js'

// El login no distingue mayúsculas: el usuario se manda siempre en minúsculas.
export function normalizeStudent({ displayName, username, password }) {
  return {
    displayName: displayName.trim(),
    username: username.trim().toLowerCase(),
    password,
  }
}

function passwordProblem(password) {
  const esCorta = password.length < MIN_PASSWORD_LENGTH || password.trim() === ''
  if (esCorta) return MESSAGES.SHORT_PASSWORD
  const esLarga = new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES
  return esLarga ? MESSAGES.LONG_PASSWORD : ''
}

// Mensaje de cada campo con problemas; sin problemas devuelve {}.
export function findStudentProblems({ displayName, username, password }) {
  const problems = {}
  const esNombreValido =
    displayName.length <= DISPLAY_NAME_MAX_LENGTH && STUDENT_DISPLAY_NAME_PATTERN.test(displayName)
  if (!esNombreValido) problems.displayName = MESSAGES.INVALID_STUDENT_NAME
  if (!USERNAME_PATTERN.test(username)) problems.username = MESSAGES.INVALID_USERNAME
  const problem = passwordProblem(password)
  if (problem) problems.password = problem
  return problems
}
