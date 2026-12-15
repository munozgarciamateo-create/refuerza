// Datos ficticios y dobles compartidos por las pruebas de la práctica.
export const SESSION_ID = 9

export function httpError(status, data = { error: 'SQLITE_ERROR: detalle interno' }) {
  const error = new Error(`Request failed with status code ${status}`)
  error.response = { status, data }
  return error
}

export function buildSession(overrides = {}) {
  return {
    id: SESSION_ID,
    studentId: 3,
    topicId: 1,
    topicName: 'Fracciones',
    status: 'in_progress',
    currentLevel: 2,
    answeredCount: 1,
    correctCount: 1,
    total: 6,
    finalLevel: null,
    needsReinforcement: null,
    ...overrides,
  }
}

export function buildQuestion(overrides = {}) {
  return {
    exerciseId: 17,
    topicId: 1,
    level: 2,
    statement: '¿Cuánto es 1/2 + 1/4?',
    options: ['2/6', '3/4', '2/4', '1/8'],
    number: 2,
    total: 6,
    ...overrides,
  }
}

export function buttonWithText(wrapper, text) {
  return wrapper.findAll('button').find((button) => button.text().includes(text))
}
