// Datos ficticios compartidos por las pruebas de los ejercicios del docente (HU-05).
export const TOPICS = [
  { id: 1, subject: 'math', name: 'Fracciones', publishedCount: 15 },
  { id: 4, subject: 'science', name: 'Células', publishedCount: 0 },
]

export const HTML_TEXT = '<img src=x onerror=alert(1)>'

export function buildExercise(overrides = {}) {
  return {
    id: 17,
    topicId: 1,
    level: 2,
    statement: '¿Cuánto es 1/2 + 1/4?',
    options: ['2/6', '3/4', '1/8', '2/4'],
    correctOption: 1,
    explanation: 'Se convierte 1/2 en 2/4 y se suma.',
    status: 'draft',
    createdBy: 1,
    ...overrides,
  }
}

// Responde cada GET según su ruta, como la API.
export function mockExerciseApi(api, exercises) {
  api.get.mockImplementation(async (path) => {
    if (path === '/exercises/topics') return { data: { topics: TOPICS } }
    if (path === '/exercises') return { data: { exercises } }
    return { data: { exercise: exercises[0] } }
  })
}
