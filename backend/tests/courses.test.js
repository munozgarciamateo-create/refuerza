// HU-03a: integración de /api/courses (docs/api.md §Panel del docente). Solo usuarios ficticios.
const request = require('supertest')
const app = require('../src/app')
const practiceService = require('../src/services/practice.service')
const {
  ROLES,
  MIN_LEVEL,
  MAX_LEVEL,
  PRACTICE_SESSION_SIZE,
  MIN_PUBLISHED_TO_PRACTICE,
  SESSION_STATUS,
} = require('../src/utils/constants')
const {
  NONEXISTENT_ID,
  userIdByLogin,
  tokenFor,
  seedTopicId,
  resetPractice,
  createTopic,
  levelsOf,
  insertPractice,
  courseIdOf,
  createCourse,
  createStudent,
  archiveExercises,
  optionFor,
} = require('./helpers/practice')

const ROSA_LOGIN = 'rosa.vargas@refuerza.test'
const ROSA = tokenFor(ROSA_LOGIN, ROLES.TEACHER)
const ANA_TOKEN = tokenFor('ana.q')
const ANA = userIdByLogin('ana.q')
const LUIS = userIdByLogin('luis.m')
const COURSE = courseIdOf(ROSA_LOGIN)
const TOPIC = seedTopicId()

const NO_PRACTICE = {
  status: 'no_practice',
  lastAccuracyPercent: null,
  lastLevel: null,
  completedSessions: 0,
  lastPracticeAt: null,
}

function get(path, token = ROSA) {
  return request(app).get(`/api/courses${path}`).set('Authorization', `Bearer ${token}`)
}

async function getStudents(query = '', courseId = COURSE) {
  const res = await get(`/${courseId}/progress${query}`)
  expect(res.status).toBe(200)
  return res.body.students
}

async function studentProgress(studentId, query = '') {
  return (await getStudents(query)).find((student) => student.id === studentId)
}

// Situación de Ana en el tema de la semilla.
async function anaInTopic(topicId = TOPIC) {
  const { topics } = await studentProgress(ANA, `?topicId=${topicId}`)
  expect(topics).toHaveLength(1)
  return topics[0]
}

const practiceOf = (studentId, overrides) =>
  insertPractice({ studentId, topicId: TOPIC, correct: 6, answered: 6, ...overrides })

const LOW = { correct: 2, answered: 6 }
const HIGH = { correct: 6, answered: 6 }

beforeEach(() => {
  resetPractice()
})

describe('GET /courses/mine', () => {
  it('200 con los cursos del docente, solo con los campos del contrato', async () => {
    const res = await get('/mine')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      courses: [{ id: COURSE, name: '3ro de Secundaria A', studentCount: 2 }],
    })
  })

  it('un curso sin estudiantes aparece con studentCount 0 y progreso vacío', async () => {
    const jorge = 'jorge.paz@refuerza.test'
    const emptyCourse = createCourse(jorge, 'Curso ficticio vacío')
    const token = tokenFor(jorge, ROLES.TEACHER)
    const mine = await get('/mine', token)
    expect(mine.body.courses).toContainEqual({
      id: emptyCourse,
      name: 'Curso ficticio vacío',
      studentCount: 0,
    })
    const progress = await get(`/${emptyCourse}/progress`, token)
    expect(progress.status).toBe(200)
    expect(progress.body).toEqual({ courseId: emptyCourse, students: [] })
  })
})

describe('GET /courses/:id/progress', () => {
  it('200 solo con los campos del contrato; primero quien necesita refuerzo', async () => {
    practiceOf(LUIS, { ...LOW, level: 2, minute: 20 })
    const res = await get(`/${COURSE}/progress?topicId=${TOPIC}`)
    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      courseId: COURSE,
      students: [
        {
          id: LUIS,
          displayName: 'Luis M.',
          needsReinforcement: true,
          topics: [
            {
              topicId: TOPIC,
              topicName: 'Fracciones',
              status: 'needs_reinforcement',
              lastAccuracyPercent: 33,
              lastLevel: 2,
              completedSessions: 1,
              lastPracticeAt: '2026-12-10T15:20:00.000Z',
            },
          ],
        },
        {
          id: ANA,
          displayName: 'Ana Q.',
          needsReinforcement: false,
          topics: [{ topicId: TOPIC, topicName: 'Fracciones', ...NO_PRACTICE }],
        },
      ],
    })
  })

  it('sin refuerzo pendiente, ordena por nombre', async () => {
    const names = (await getStudents()).map((student) => student.displayName)
    expect(names).toEqual(['Ana Q.', 'Luis M.'])
  })

  it('sin topicId trae los mismos temas que se pueden practicar', async () => {
    const topics = await request(app).get('/api/topics').set('Authorization', `Bearer ${ROSA}`)
    const { topics: progress } = await studentProgress(ANA)
    expect(progress.map((topic) => topic.topicId)).toEqual(
      topics.body.topics.map((topic) => topic.id),
    )
  })

  it.each([
    [3, 5, 60, 'ok'],
    [3, 6, 50, 'needs_reinforcement'],
    [0, 6, 0, 'needs_reinforcement'],
    [4, 6, 67, 'ok'],
  ])('umbral de refuerzo: %i aciertos de %i, porcentaje %i → %s', async (correct, answered, percent, status) => {
    practiceOf(ANA, { correct, answered })
    expect(await anaInTopic()).toMatchObject({ lastAccuracyPercent: percent, status })
  })

  it.each([
    ['mala y luego buena', LOW, HIGH, 'ok', 100],
    ['buena y luego mala', HIGH, LOW, 'needs_reinforcement', 33],
  ])('manda la última práctica: %s', async (_caso, first, last, status, percent) => {
    practiceOf(ANA, { ...first, minute: 1, level: MIN_LEVEL })
    practiceOf(ANA, { ...last, minute: 2, level: MAX_LEVEL })
    expect(await anaInTopic()).toMatchObject({
      status,
      lastAccuracyPercent: percent,
      lastLevel: MAX_LEVEL,
      completedSessions: 2,
    })
  })

  it('la última es la que terminó después, aunque se haya guardado antes', async () => {
    practiceOf(ANA, { ...LOW, minute: 30 })
    practiceOf(ANA, { ...HIGH, minute: 10 })
    expect(await anaInTopic()).toMatchObject({ status: 'needs_reinforcement' })
  })

  it('si terminaron en el mismo segundo, manda la más nueva', async () => {
    practiceOf(ANA, { ...LOW, minute: 5 })
    practiceOf(ANA, { ...HIGH, minute: 5 })
    expect(await anaInTopic()).toMatchObject({ status: 'ok', completedSessions: 2 })
  })

  it('una práctica en curso no cuenta', async () => {
    practiceOf(ANA, { ...HIGH, minute: 1 })
    practiceOf(ANA, { correct: 0, answered: 3, minute: 2, status: SESSION_STATUS.IN_PROGRESS })
    expect(await anaInTopic()).toMatchObject({ status: 'ok', completedSessions: 1 })
  })

  it('una práctica cerrada sin respuestas no cuenta', async () => {
    practiceOf(ANA, { correct: 0, answered: 0 })
    expect(await anaInTopic()).toMatchObject(NO_PRACTICE)
  })

  it('basta un tema bajo el umbral para marcar al estudiante', async () => {
    const otherTopic = createTopic(levelsOf(MIN_PUBLISHED_TO_PRACTICE))
    practiceOf(ANA, HIGH)
    practiceOf(ANA, { ...LOW, topicId: otherTopic })
    const ana = await studentProgress(ANA)
    expect(ana.needsReinforcement).toBe(true)
    const statusOf = (id) => ana.topics.find((topic) => topic.topicId === id).status
    expect([statusOf(TOPIC), statusOf(otherTopic)]).toEqual(['ok', 'needs_reinforcement'])
  })

  it('un tema ya no practicable se conserva solo para quien lo practicó', async () => {
    const archived = createTopic(levelsOf(MIN_PUBLISHED_TO_PRACTICE))
    practiceOf(ANA, { ...LOW, topicId: archived })
    archiveExercises(archived)
    const topicIds = async (id) => (await studentProgress(id)).topics.map((topic) => topic.topicId)
    expect(await topicIds(ANA)).toContain(archived)
    expect(await topicIds(LUIS)).not.toContain(archived)
  })

  it('refleja una práctica real hecha por el estudiante', async () => {
    const { id } = practiceService.startSession(ANA, { topicId: TOPIC })
    for (let i = 0; i < PRACTICE_SESSION_SIZE; i += 1) {
      const { exerciseId } = practiceService.getNextQuestion(ANA, id)
      practiceService.answerQuestion(ANA, id, {
        exerciseId,
        chosenOption: optionFor(exerciseId, false),
      })
    }
    expect(await anaInTopic()).toMatchObject({
      status: 'needs_reinforcement',
      lastAccuracyPercent: 0,
      completedSessions: 1,
    })
  })

  it.each(['abc', '0', '1.5', ''])('?topicId=%s → 400', async (topicId) => {
    const res = await get(`/${COURSE}/progress?topicId=${topicId}`)
    expect(res.status).toBe(400)
    expect(res.body.details.map((detail) => detail.field)).toEqual(['topicId'])
  })

  it('tema inexistente → 404', async () => {
    const res = await get(`/${COURSE}/progress?topicId=${NONEXISTENT_ID}`)
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Tema no encontrado' })
  })
})

describe('GET /courses/:id/students/:studentId/practice-sessions', () => {
  const detail = (studentId) => get(`/${COURSE}/students/${studentId}/practice-sessions`)

  it('200 de la más reciente a la más antigua, solo con los campos del contrato', async () => {
    const finished = practiceOf(ANA, { ...LOW, level: 2, minute: 1 })
    const current = practiceOf(ANA, {
      correct: 0,
      answered: 0,
      minute: 2,
      status: SESSION_STATUS.IN_PROGRESS,
    })
    practiceOf(LUIS, HIGH)

    const res = await detail(ANA)
    expect(res.status).toBe(200)
    const common = { topicId: TOPIC, topicName: 'Fracciones', total: PRACTICE_SESSION_SIZE }
    expect(res.body).toEqual({
      student: { id: ANA, displayName: 'Ana Q.' },
      sessions: [
        {
          ...common,
          id: current,
          status: SESSION_STATUS.IN_PROGRESS,
          answeredCount: 0,
          correctCount: 0,
          accuracyPercent: null,
          finalLevel: null,
          needsReinforcement: null,
          startedAt: '2026-12-10T15:02:00.000Z',
          completedAt: null,
        },
        {
          ...common,
          id: finished,
          status: SESSION_STATUS.COMPLETED,
          answeredCount: 6,
          correctCount: 2,
          accuracyPercent: 33,
          finalLevel: 2,
          needsReinforcement: true,
          startedAt: '2026-12-10T15:01:00.000Z',
          completedAt: '2026-12-10T15:01:00.000Z',
        },
      ],
    })
  })

  it('un estudiante sin prácticas → lista vacía', async () => {
    const res = await detail(ANA)
    expect(res.status).toBe(200)
    expect(res.body.sessions).toEqual([])
  })

  it('studentId mal formado → 400', async () => {
    const res = await detail('abc')
    expect(res.status).toBe(400)
    expect(res.body.details.map((item) => item.field)).toEqual(['studentId'])
  })

  it.each([
    ['inexistente', NONEXISTENT_ID],
    ['que es un docente', userIdByLogin(ROSA_LOGIN)],
  ])('un id %s → 404', async (_caso, studentId) => {
    const res = await detail(studentId)
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Estudiante no encontrado' })
  })

  it('un estudiante de otro curso del mismo docente → 403 desde este curso', async () => {
    const otherCourse = createCourse(ROSA_LOGIN, 'Otro curso ficticio')
    const res = await detail(createStudent(otherCourse, 'Eva P.'))
    expect(res.status).toBe(403)
  })
})

describe('permisos e identificadores en todas las rutas', () => {
  const COURSE_ROUTES = [
    ['progress', (id) => `/${id}/progress`],
    ['detalle', (id) => `/${id}/students/${ANA}/practice-sessions`],
  ]
  const ROUTES = [['mine', () => '/mine'], ...COURSE_ROUTES]

  it.each(ROUTES)('%s sin token → 401', async (_ruta, path) => {
    const res = await request(app).get(`/api/courses${path(COURSE)}`)
    expect(res.status).toBe(401)
    expect(res.body).toEqual({ error: 'Token no proporcionado' })
  })

  it.each(ROUTES)('%s con rol estudiante → 403', async (_ruta, path) => {
    const res = await get(path(COURSE), ANA_TOKEN)
    expect(res.status).toBe(403)
    expect(res.body).toEqual({ error: 'No tienes permiso para esta acción' })
  })

  it.each(COURSE_ROUTES)('%s de un curso inexistente → 404', async (_ruta, path) => {
    const res = await get(path(NONEXISTENT_ID))
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Curso no encontrado' })
  })

  it.each(COURSE_ROUTES)('%s con un id de curso mal formado → 400', async (_ruta, path) => {
    const res = await get(path('abc'))
    expect(res.status).toBe(400)
    expect(res.body.details.map((detail) => detail.field)).toEqual(['id'])
  })
})
