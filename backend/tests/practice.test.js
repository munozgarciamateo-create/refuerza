// HU-02a: integración de /api/practice-sessions (docs/api.md §Práctica). Solo usuarios ficticios.
const request = require('supertest')
const app = require('../src/app')
const {
  ROLES,
  MIN_LEVEL,
  MAX_LEVEL,
  STREAK_TO_LEVEL_UP,
  STREAK_TO_LEVEL_DOWN,
  OPTIONS_PER_EXERCISE,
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
  answerKey,
  optionFor,
  attemptRows,
} = require('./helpers/practice')

const BASE = '/api/practice-sessions'
const ANA = tokenFor('ana.q')
const LUIS = tokenFor('luis.m')
const TEACHER = tokenFor('rosa.vargas@refuerza.test', ROLES.TEACHER)
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
const INVALID_DATA = 'Datos inválidos'
const FORBIDDEN = { error: 'No tienes permiso para esta acción' }
const SESSION_NOT_FOUND = { error: 'Práctica no encontrada' }
const NOT_CURRENT_QUESTION = { error: 'Esa no es tu pregunta actual o ya la respondiste' }
const SESSION_FINISHED = { error: 'Esta práctica ya terminó' }

const authed = (req, token) => req.set('Authorization', `Bearer ${token}`)
const get = (path, token = ANA) => authed(request(app).get(`${BASE}${path}`), token)
const post = (path, body, token = ANA) => authed(request(app).post(`${BASE}${path}`), token).send(body)

async function startSession(topicId = seedTopicId(), token = ANA) {
  const res = await post('', { topicId }, token)
  expect(res.status).toBe(201)
  return res.body.session
}

async function nextQuestion(sessionId) {
  const res = await get(`/${sessionId}/next`)
  expect(res.status).toBe(200)
  return res.body.question
}

async function answerNext(sessionId, acierta = true) {
  const { exerciseId } = await nextQuestion(sessionId)
  const chosenOption = optionFor(exerciseId, acierta)
  const res = await post(`/${sessionId}/answers`, { exerciseId, chosenOption })
  expect(res.status).toBe(200)
  return { exerciseId, body: res.body }
}

async function completeSession(sessionId) {
  let last
  for (let i = 0; i < PRACTICE_SESSION_SIZE; i += 1) {
    last = await answerNext(sessionId)
  }
  return last
}

beforeEach(() => {
  resetPractice()
})

describe('POST /practice-sessions', () => {
  it('201 con la sesión, solo con los campos del contrato y fechas ISO', async () => {
    const res = await post('', { topicId: seedTopicId() })
    expect(res.status).toBe(201)
    expect(res.body).toEqual({
      session: {
        id: expect.any(Number),
        studentId: userIdByLogin('ana.q'),
        topicId: seedTopicId(),
        topicName: 'Fracciones',
        status: SESSION_STATUS.IN_PROGRESS,
        currentLevel: MIN_LEVEL,
        answeredCount: 0,
        correctCount: 0,
        total: PRACTICE_SESSION_SIZE,
        finalLevel: null,
        needsReinforcement: null,
        startedAt: expect.stringMatching(ISO_UTC),
        completedAt: null,
      },
    })
  })

  it('ignora campos extra del cuerpo (no se puede crear para otro estudiante)', async () => {
    const body = { topicId: seedTopicId(), studentId: userIdByLogin('luis.m'), currentLevel: 3 }
    const res = await post('', body)
    expect(res.status).toBe(201)
    expect(res.body.session).toMatchObject({
      studentId: userIdByLogin('ana.q'),
      currentLevel: MIN_LEVEL,
    })
  })

  it.each([{}, { topicId: null }, { topicId: '1' }, { topicId: 0 }, { topicId: -1 }, { topicId: 1.5 }])(
    'topicId inválido (%j) → 400 con details',
    async (body) => {
      const res = await post('', body)
      expect(res.status).toBe(400)
      expect(res.body.error).toBe(INVALID_DATA)
      expect(res.body.details.map((detail) => detail.field)).toEqual(['topicId'])
    },
  )

  it('tema inexistente → 404', async () => {
    const res = await post('', { topicId: NONEXISTENT_ID })
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Tema no encontrado' })
  })

  it('tema con ejercicios insuficientes → 409', async () => {
    const res = await post('', { topicId: createTopic(levelsOf(MIN_PUBLISHED_TO_PRACTICE - 1)) })
    expect(res.status).toBe(409)
    expect(res.body).toEqual({ error: 'Este tema todavía no tiene ejercicios suficientes' })
  })

  it('ya hay una en curso del tema → 409 con sessionId (RN-04)', async () => {
    const session = await startSession()
    const res = await post('', { topicId: seedTopicId() })
    expect(res.status).toBe(409)
    expect(res.body).toEqual({
      error: 'Ya tienes una práctica en curso de este tema',
      sessionId: session.id,
    })
  })
})

describe('GET /practice-sessions/:id/next', () => {
  it('200 con la pregunta, solo con los campos del contrato', async () => {
    const { id } = await startSession()
    const res = await get(`/${id}/next`)
    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      question: {
        exerciseId: expect.any(Number),
        topicId: seedTopicId(),
        level: MIN_LEVEL,
        statement: expect.any(String),
        options: expect.any(Array),
        number: 1,
        total: PRACTICE_SESSION_SIZE,
      },
    })
    expect(res.body.question.options).toHaveLength(OPTIONS_PER_EXERCISE)
  })

  it('no se puede saltar: pedirla otra vez, incluso a la vez, devuelve la misma', async () => {
    const { id } = await startSession()
    const [a, b] = await Promise.all([get(`/${id}/next`), get(`/${id}/next`)])
    expect(a.status).toBe(200)
    expect(b.body).toEqual(a.body)
    expect(await nextQuestion(id)).toEqual(a.body.question)
  })

  it('después de responder avanza a la pregunta 2', async () => {
    const { id } = await startSession()
    const { exerciseId } = await answerNext(id)
    const question = await nextQuestion(id)
    expect(question.number).toBe(2)
    expect(question.exerciseId).not.toBe(exerciseId)
  })
})

describe('POST /practice-sessions/:id/answers', () => {
  it.each([true, false])('con acierto = %s → 200 con la corrección', async (acierta) => {
    const session = await startSession()
    const { exerciseId, body } = await answerNext(session.id, acierta)
    expect(body).toEqual({
      isCorrect: acierta,
      ...answerKey(exerciseId),
      session: { ...session, answeredCount: 1, correctCount: Number(acierta) },
    })
  })

  it.each([-1, OPTIONS_PER_EXERCISE, '1', 1.5, null, undefined])(
    'chosenOption inválido (%s) → 400 y no guarda el intento',
    async (chosenOption) => {
      const { id } = await startSession()
      const { exerciseId } = await nextQuestion(id)
      const res = await post(`/${id}/answers`, { exerciseId, chosenOption })
      expect(res.status).toBe(400)
      expect(res.body.details.map((detail) => detail.field)).toEqual(['chosenOption'])
      expect(attemptRows(id)).toEqual([])
    },
  )

  it('cuerpo vacío → 400 con los dos campos', async () => {
    const { id } = await startSession()
    const res = await post(`/${id}/answers`, {})
    expect(res.status).toBe(400)
    expect(res.body.details.map((detail) => detail.field)).toEqual(['exerciseId', 'chosenOption'])
  })

  it('ejercicio inexistente → 404', async () => {
    const { id } = await startSession()
    await nextQuestion(id)
    const res = await post(`/${id}/answers`, { exerciseId: NONEXISTENT_ID, chosenOption: 0 })
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Ejercicio no encontrado' })
  })

  it('responder dos veces la misma pregunta → 409', async () => {
    const { id } = await startSession()
    const { exerciseId } = await answerNext(id)
    const res = await post(`/${id}/answers`, { exerciseId, chosenOption: 0 })
    expect(res.status).toBe(409)
    expect(res.body).toEqual(NOT_CURRENT_QUESTION)
    expect(attemptRows(id)).toHaveLength(1)
  })
})

describe('práctica completa (HU-02, RN-08)', () => {
  it('a las 6 respuestas queda completed con resumen y ya no acepta nada más', async () => {
    const { id } = await startSession()
    const { exerciseId, body } = await completeSession(id)
    expect(body.session).toMatchObject({
      status: SESSION_STATUS.COMPLETED,
      answeredCount: PRACTICE_SESSION_SIZE,
      correctCount: PRACTICE_SESSION_SIZE,
      finalLevel: MAX_LEVEL,
      needsReinforcement: false,
      completedAt: expect.stringMatching(ISO_UTC),
    })

    const next = await get(`/${id}/next`)
    expect(next.status).toBe(409)
    expect(next.body).toEqual(SESSION_FINISHED)
    const again = await post(`/${id}/answers`, { exerciseId, chosenOption: 0 })
    expect(again.status).toBe(409)
    expect(again.body).toEqual(SESSION_FINISHED)
  })

  it('al terminar puede empezar una sesión nueva del mismo tema', async () => {
    const first = await startSession()
    await completeSession(first.id)
    const second = await startSession()
    expect(second.id).not.toBe(first.id)
  })
})

describe('dificultad adaptativa (HU-04, RN-07)', () => {
  const MIDDLE_LEVEL = MIN_LEVEL + 1

  async function answerMany(sessionId, acierta, times) {
    let last
    for (let i = 0; i < times; i += 1) {
      last = await answerNext(sessionId, acierta)
    }
    return last.body.session
  }

  it('sube tras 3 aciertos seguidos y baja tras 2 errores seguidos', async () => {
    const { id } = await startSession()
    expect((await answerMany(id, true, STREAK_TO_LEVEL_UP)).currentLevel).toBe(MIDDLE_LEVEL)
    expect((await answerMany(id, false, STREAK_TO_LEVEL_DOWN)).currentLevel).toBe(MIN_LEVEL)
  })

  it('al subir, la pregunta nueva es del nivel nuevo y llega sin la respuesta (R-09)', async () => {
    const { id } = await startSession()
    await answerMany(id, true, STREAK_TO_LEVEL_UP)
    const question = await nextQuestion(id)
    expect(question.level).toBe(MIDDLE_LEVEL)
    expect(Object.keys(question).sort()).toEqual(
      ['exerciseId', 'level', 'number', 'options', 'statement', 'topicId', 'total'],
    )
  })

  it('las rachas son internas: la sesión trae solo los campos del contrato', async () => {
    const session = await startSession()
    const updated = await answerMany(session.id, true, STREAK_TO_LEVEL_UP)
    expect(Object.keys(updated).sort()).toEqual(Object.keys(session).sort())
  })
})

describe('GET /practice-sessions/:id', () => {
  it('el dueño ve el estado de su sesión', async () => {
    const session = await startSession()
    const res = await get(`/${session.id}`)
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ session })
  })
})

describe('GET /practice-sessions/mine', () => {
  it('sin sesiones → lista vacía', async () => {
    const res = await get('/mine')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ sessions: [] })
  })

  it('solo las propias, de la más reciente a la más antigua', async () => {
    const first = await startSession()
    const second = await startSession(createTopic(levelsOf(MIN_PUBLISHED_TO_PRACTICE)))
    await startSession(seedTopicId(), LUIS)
    const res = await get('/mine')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ sessions: [second, first] })
  })

  it('?topicId= filtra por tema', async () => {
    const session = await startSession()
    await startSession(createTopic(levelsOf(MIN_PUBLISHED_TO_PRACTICE)))
    const res = await get(`/mine?topicId=${seedTopicId()}`)
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ sessions: [session] })
  })

  it.each(['abc', '0', '1.5', ''])('?topicId=%s → 400', async (topicId) => {
    const res = await get(`/mine?topicId=${topicId}`)
    expect(res.status).toBe(400)
    expect(res.body.details.map((detail) => detail.field)).toEqual(['topicId'])
  })
})

const ROUTES = [
  ['POST', '', { topicId: 1 }],
  ['GET', '/mine'],
  ['GET', '/1'],
  ['GET', '/1/next'],
  ['POST', '/1/answers', { exerciseId: 1, chosenOption: 0 }],
]
const ID_ROUTES = [
  ['GET', (id) => `/${id}`],
  ['GET', (id) => `/${id}/next`],
  ['POST', (id) => `/${id}/answers`, { exerciseId: 1, chosenOption: 0 }],
]

describe('permisos e identificadores en todas las rutas', () => {
  it.each(ROUTES)('%s %s sin token → 401', async (method, path, body) => {
    const res = await request(app)[method.toLowerCase()](`${BASE}${path}`).send(body)
    expect(res.status).toBe(401)
  })

  it.each(ROUTES)('%s %s con rol docente → 403', async (method, path, body) => {
    const res = await authed(request(app)[method.toLowerCase()](`${BASE}${path}`), TEACHER).send(body)
    expect(res.status).toBe(403)
    expect(res.body).toEqual(FORBIDDEN)
  })

  it.each(ID_ROUTES)('%s %s de una sesión inexistente → 404', async (method, path, body) => {
    const url = `${BASE}${path(NONEXISTENT_ID)}`
    const res = await authed(request(app)[method.toLowerCase()](url), ANA).send(body)
    expect(res.status).toBe(404)
    expect(res.body).toEqual(SESSION_NOT_FOUND)
  })

  it.each(ID_ROUTES)('%s %s con un id mal formado → 400', async (method, path, body) => {
    const url = `${BASE}${path('abc')}`
    const res = await authed(request(app)[method.toLowerCase()](url), ANA).send(body)
    expect(res.status).toBe(400)
    expect(res.body.details.map((detail) => detail.field)).toEqual(['id'])
  })
})
