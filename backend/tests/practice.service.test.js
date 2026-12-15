// Unitarias de services/practice.service.js y topic.service.js (HU-02a y HU-04: RN-04 a RN-09).
const {
  MIN_LEVEL,
  MAX_LEVEL,
  PRACTICE_SESSION_SIZE,
  MIN_PUBLISHED_TO_PRACTICE,
  STREAK_TO_LEVEL_UP,
  STREAK_TO_LEVEL_DOWN,
  SESSION_STATUS,
} = require('../src/utils/constants')
const {
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
} = require('../src/utils/errors')
const {
  NONEXISTENT_ID,
  userIdByLogin,
  seedTopicId,
  resetPractice,
  createTopic,
  levelsOf,
  insertCompletedSession,
  archiveExercises,
  addExercises,
  answerKey,
  optionFor,
  sessionRow,
  attemptRows,
  forcePendingExercise,
} = require('./helpers/practice')

const MIDDLE_LEVEL = MIN_LEVEL + 1
const ANA = userIdByLogin('ana.q')
const LUIS = userIdByLogin('luis.m')

let practice

// El servicio se carga aquí para que, si falta, falle cada prueba y no el archivo entero.
beforeEach(() => {
  resetPractice()
  practice = require('../src/services/practice.service')
})

function start(topicId, studentId = ANA) {
  return practice.startSession(studentId, { topicId })
}

function answerNext(sessionId, acierta) {
  const question = practice.getNextQuestion(ANA, sessionId)
  const result = practice.answerQuestion(ANA, sessionId, {
    exerciseId: question.exerciseId,
    chosenOption: optionFor(question.exerciseId, acierta),
  })
  return { question, result }
}

// Responde `total` preguntas; las primeras `aciertos` bien y el resto mal.
function play(sessionId, aciertos, total) {
  return Array.from({ length: total }, (_, i) => answerNext(sessionId, i < aciertos))
}

function captureError(action) {
  try {
    action()
  } catch (err) {
    return err
  }
  throw new Error('Se esperaba un error y no hubo ninguno')
}

describe('topic.service.listTopics', () => {
  it('devuelve solo temas con ejercicios publicados suficientes', () => {
    const topicService = require('../src/services/topic.service')
    const suficiente = createTopic(levelsOf(MIN_PUBLISHED_TO_PRACTICE))
    const insuficiente = createTopic(levelsOf(MIN_PUBLISHED_TO_PRACTICE - 1))
    const ids = topicService.listTopics().map((topic) => topic.id)
    expect(ids).toContain(suficiente)
    expect(ids).not.toContain(insuficiente)
  })
})

describe('startSession (RN-04)', () => {
  it('sin sesiones previas empieza en MIN_LEVEL, en curso y con contadores en 0', () => {
    expect(start(seedTopicId())).toMatchObject({
      studentId: ANA,
      topicId: seedTopicId(),
      status: SESSION_STATUS.IN_PROGRESS,
      currentLevel: MIN_LEVEL,
      answeredCount: 0,
      correctCount: 0,
      total: PRACTICE_SESSION_SIZE,
      finalLevel: null,
      needsReinforcement: null,
      completedAt: null,
    })
  })

  it('empieza en el nivel final de la ÚLTIMA sesión completada de ese tema', () => {
    insertCompletedSession(ANA, seedTopicId(), MAX_LEVEL)
    insertCompletedSession(ANA, seedTopicId(), MIDDLE_LEVEL)
    expect(start(seedTopicId()).currentLevel).toBe(MIDDLE_LEVEL)
  })

  it('no usa el nivel de otro estudiante ni de otro tema', () => {
    insertCompletedSession(LUIS, seedTopicId(), MAX_LEVEL)
    insertCompletedSession(ANA, createTopic([]), MAX_LEVEL)
    expect(start(seedTopicId()).currentLevel).toBe(MIN_LEVEL)
  })

  it('acepta un tema justo en MIN_PUBLISHED_TO_PRACTICE', () => {
    const topicId = createTopic(levelsOf(MIN_PUBLISHED_TO_PRACTICE))
    expect(start(topicId).topicId).toBe(topicId)
  })

  it('rechaza un tema con uno menos que el mínimo (ConflictError)', () => {
    const topicId = createTopic(levelsOf(MIN_PUBLISHED_TO_PRACTICE - 1))
    expect(() => start(topicId)).toThrowError(ConflictError)
  })

  it('tema inexistente → NotFoundError', () => {
    expect(() => start(NONEXISTENT_ID)).toThrowError(NotFoundError)
  })

  it('con una sesión en curso del tema → ConflictError con sessionId', () => {
    const session = start(seedTopicId())
    const error = captureError(() => start(seedTopicId()))
    expect(error).toBeInstanceOf(ConflictError)
    expect(error.extra).toEqual({ sessionId: session.id })
  })

  it('puede tener en curso sesiones de dos temas distintos', () => {
    start(seedTopicId())
    const otroTema = createTopic(levelsOf(MIN_PUBLISHED_TO_PRACTICE))
    expect(start(otroTema).status).toBe(SESSION_STATUS.IN_PROGRESS)
  })

  it('un usuario que ya no existe → UnauthorizedError, no un error de clave foránea', () => {
    expect(() => start(seedTopicId(), NONEXISTENT_ID)).toThrowError(UnauthorizedError)
  })
})

describe('total de la sesión: preguntas que de verdad va a responder (RN-08)', () => {
  it.each([
    [MIN_PUBLISHED_TO_PRACTICE, MIN_PUBLISHED_TO_PRACTICE],
    [PRACTICE_SESSION_SIZE, PRACTICE_SESSION_SIZE],
    [PRACTICE_SESSION_SIZE + 1, PRACTICE_SESSION_SIZE],
  ])('con %i ejercicios publicados → total %i', (publicados, total) => {
    expect(start(createTopic(levelsOf(publicados))).total).toBe(total)
  })

  it('un tema con 5 ejercicios llega a la "Pregunta 5 de 5" y ahí termina', () => {
    const { id } = start(createTopic(levelsOf(MIN_PUBLISHED_TO_PRACTICE)))
    const jugadas = play(id, 0, MIN_PUBLISHED_TO_PRACTICE)
    expect(jugadas.map(({ question }) => [question.number, question.total])).toEqual([
      [1, 5],
      [2, 5],
      [3, 5],
      [4, 5],
      [5, 5],
    ])
    expect(jugadas.at(-1).result.session).toMatchObject({
      status: SESSION_STATUS.COMPLETED,
      answeredCount: 5,
      total: 5,
    })
  })

  it('el total no cambia si se publican ejercicios durante la sesión', () => {
    const topicId = createTopic(levelsOf(MIN_PUBLISHED_TO_PRACTICE))
    const { id } = start(topicId)
    addExercises(topicId, levelsOf(1))
    const { session } = play(id, 0, MIN_PUBLISHED_TO_PRACTICE).at(-1).result
    expect(session).toMatchObject({
      status: SESSION_STATUS.COMPLETED,
      total: MIN_PUBLISHED_TO_PRACTICE,
    })
  })
})

describe('getNextQuestion (RN-05)', () => {
  it('devuelve la misma pregunta mientras esté pendiente', () => {
    const { id } = start(seedTopicId())
    const primera = practice.getNextQuestion(ANA, id)
    expect(practice.getNextQuestion(ANA, id)).toEqual(primera)
    expect(primera).toMatchObject({ number: 1, total: PRACTICE_SESSION_SIZE, level: MIN_LEVEL })
  })

  it('no repite ejercicios dentro de la sesión', () => {
    const { id } = start(seedTopicId())
    const ids = play(id, 0, PRACTICE_SESSION_SIZE).map(({ question }) => question.exerciseId)
    expect(new Set(ids).size).toBe(PRACTICE_SESSION_SIZE)
  })

  it('agotado el nivel, usa el más cercano disponible', () => {
    const { id } = start(createTopic([MAX_LEVEL, MIDDLE_LEVEL, MIN_LEVEL, MIDDLE_LEVEL, MIN_LEVEL]))
    const levels = play(id, 0, MIN_PUBLISHED_TO_PRACTICE).map(({ question }) => question.level)
    expect(levels).toEqual([MIN_LEVEL, MIN_LEVEL, MIDDLE_LEVEL, MIDDLE_LEVEL, MAX_LEVEL])
  })

  it('si dos niveles están a la misma distancia, elige el más bajo', () => {
    const topicId = createTopic([MAX_LEVEL, MAX_LEVEL, MIDDLE_LEVEL, MIN_LEVEL, MIN_LEVEL])
    insertCompletedSession(ANA, topicId, MIDDLE_LEVEL)
    const { id } = start(topicId)
    const levels = play(id, 0, MIN_PUBLISHED_TO_PRACTICE).map(({ question }) => question.level)
    expect(levels).toEqual([MIDDLE_LEVEL, MIN_LEVEL, MIN_LEVEL, MAX_LEVEL, MAX_LEVEL])
  })

  it('una pregunta pendiente que se archiva se mantiene y se puede responder', () => {
    const topicId = createTopic(levelsOf(MIN_PUBLISHED_TO_PRACTICE))
    const { id } = start(topicId)
    const pendiente = practice.getNextQuestion(ANA, id)
    archiveExercises(topicId)
    expect(practice.getNextQuestion(ANA, id)).toEqual(pendiente)
    expect(answerNext(id, true).result.isCorrect).toBe(true)
  })

  it('si no quedan ejercicios, completa la sesión y lanza ConflictError (RN-08)', () => {
    const topicId = createTopic(levelsOf(MIN_PUBLISHED_TO_PRACTICE))
    const { id } = start(topicId)
    archiveExercises(topicId)
    expect(() => practice.getNextQuestion(ANA, id)).toThrowError(ConflictError)
    expect(practice.getSession(ANA, id)).toMatchObject({
      status: SESSION_STATUS.COMPLETED,
      needsReinforcement: null,
    })
  })
})

describe('answerQuestion (RN-06)', () => {
  it.each([true, false])('con acierto = %s devuelve isCorrect, correctOption y explanation', (acierta) => {
    const { id } = start(seedTopicId())
    const { question, result } = answerNext(id, acierta)
    expect(result).toEqual({
      isCorrect: acierta,
      ...answerKey(question.exerciseId),
      session: expect.objectContaining({ id, answeredCount: 1, correctCount: Number(acierta) }),
    })
  })

  it('guarda el intento con la opción elegida y el nivel de la sesión', () => {
    const { id } = start(seedTopicId())
    const { question } = answerNext(id, true)
    expect(attemptRows(id)).toEqual([
      expect.objectContaining({
        exercise_id: question.exerciseId,
        chosen_option: optionFor(question.exerciseId, true),
        is_correct: 1,
        level_at_attempt: MIN_LEVEL,
      }),
    ])
  })

  it('sin haber pedido la pregunta → ConflictError', () => {
    const { id } = start(seedTopicId())
    const { question } = answerNext(id, true)
    const body = { exerciseId: question.exerciseId, chosenOption: 0 }
    expect(() => practice.answerQuestion(ANA, id, body)).toThrowError(ConflictError)
    expect(attemptRows(id)).toHaveLength(1)
  })

  it('si el intento ya existe (UNIQUE), da ConflictError y no cambia los contadores', () => {
    const { id } = start(seedTopicId())
    const { question } = answerNext(id, true)
    forcePendingExercise(id, question.exerciseId)
    const antes = sessionRow(id)

    const body = { exerciseId: question.exerciseId, chosenOption: 0 }
    expect(() => practice.answerQuestion(ANA, id, body)).toThrowError(ConflictError)
    expect(sessionRow(id)).toEqual(antes)
    expect(attemptRows(id)).toHaveLength(1)
  })

  it('ejercicio inexistente → NotFoundError', () => {
    const { id } = start(seedTopicId())
    practice.getNextQuestion(ANA, id)
    const body = { exerciseId: NONEXISTENT_ID, chosenOption: 0 }
    expect(() => practice.answerQuestion(ANA, id, body)).toThrowError(NotFoundError)
  })

  it('cuerpo ausente → ValidationError', () => {
    const { id } = start(seedTopicId())
    expect(() => practice.answerQuestion(ANA, id, undefined)).toThrowError(ValidationError)
  })
})

describe('cierre de la sesión (RN-08)', () => {
  it('con uno menos que PRACTICE_SESSION_SIZE sigue en curso', () => {
    const { id } = start(seedTopicId())
    play(id, 0, PRACTICE_SESSION_SIZE - 1)
    expect(practice.getSession(ANA, id)).toMatchObject({
      status: SESSION_STATUS.IN_PROGRESS,
      finalLevel: null,
      needsReinforcement: null,
      completedAt: null,
    })
  })

  it.each([
    [3, true, MIN_LEVEL],
    [4, false, MIN_LEVEL],
    [6, false, MAX_LEVEL],
    [0, true, MIN_LEVEL],
  ])('con %i aciertos de 6 → completed, needsReinforcement = %s y finalLevel = %i', (aciertos, necesitaRefuerzo, finalLevel) => {
    const { id } = start(seedTopicId())
    const { session } = play(id, aciertos, PRACTICE_SESSION_SIZE).at(-1).result
    expect(session).toMatchObject({
      status: SESSION_STATUS.COMPLETED,
      answeredCount: PRACTICE_SESSION_SIZE,
      correctCount: aciertos,
      finalLevel,
      needsReinforcement: necesitaRefuerzo,
      completedAt: expect.any(String),
    })
  })

  it.each([
    [3, false],
    [2, true],
  ])('tema con 5 ejercicios: %i de 5 (límite 60 %%) → needsReinforcement = %s', (aciertos, necesitaRefuerzo) => {
    const { id } = start(createTopic(levelsOf(MIN_PUBLISHED_TO_PRACTICE)))
    const { session } = play(id, aciertos, MIN_PUBLISHED_TO_PRACTICE).at(-1).result
    expect(session).toMatchObject({
      status: SESSION_STATUS.COMPLETED,
      answeredCount: MIN_PUBLISHED_TO_PRACTICE,
      needsReinforcement: necesitaRefuerzo,
    })
  })
})

describe('dificultad adaptativa (HU-04, RN-07)', () => {
  function startAt(level, topicId = seedTopicId()) {
    insertCompletedSession(ANA, topicId, level)
    return start(topicId).id
  }

  // Responde en orden (true = acierto) y devuelve cada pregunta con su resultado.
  function playAnswers(sessionId, answers) {
    return answers.map((acierta) => answerNext(sessionId, acierta))
  }

  const levelsAfter = (jugadas) => jugadas.map(({ result }) => result.session.currentLevel)

  it('sube un nivel justo al tercer acierto seguido', () => {
    const { id } = start(seedTopicId())
    const jugadas = play(id, STREAK_TO_LEVEL_UP, STREAK_TO_LEVEL_UP)
    expect(levelsAfter(jugadas)).toEqual([MIN_LEVEL, MIN_LEVEL, MIDDLE_LEVEL])
    expect(sessionRow(id)).toMatchObject({ correct_streak: 0, wrong_streak: 0 })
  })

  it('baja un nivel justo al segundo error seguido', () => {
    const id = startAt(MAX_LEVEL)
    const jugadas = play(id, 0, STREAK_TO_LEVEL_DOWN)
    expect(levelsAfter(jugadas)).toEqual([MAX_LEVEL, MIDDLE_LEVEL])
    expect(sessionRow(id)).toMatchObject({ correct_streak: 0, wrong_streak: 0 })
  })

  it('si alterna aciertos y errores, el nivel no cambia', () => {
    const id = startAt(MIDDLE_LEVEL)
    const jugadas = playAnswers(id, [true, true, false, true, false])
    expect(new Set(levelsAfter(jugadas))).toEqual(new Set([MIDDLE_LEVEL]))
  })

  it('la pregunta siguiente ya es del nivel nuevo', () => {
    const { id } = start(seedTopicId())
    play(id, STREAK_TO_LEVEL_UP, STREAK_TO_LEVEL_UP)
    expect(practice.getNextQuestion(ANA, id).level).toBe(MIDDLE_LEVEL)
  })

  it('cada intento guarda el nivel que tenía al responder, no el nuevo', () => {
    const { id } = start(seedTopicId())
    play(id, STREAK_TO_LEVEL_UP + 1, STREAK_TO_LEVEL_UP + 1)
    expect(attemptRows(id).map((attempt) => attempt.level_at_attempt)).toEqual([
      MIN_LEVEL,
      MIN_LEVEL,
      MIN_LEVEL,
      MIDDLE_LEVEL,
    ])
  })

  it('también cuentan las preguntas de otro nivel (RN-05)', () => {
    const { id } = start(createTopic(levelsOf(MIN_PUBLISHED_TO_PRACTICE, MAX_LEVEL)))
    const jugadas = play(id, STREAK_TO_LEVEL_UP, STREAK_TO_LEVEL_UP)
    expect(jugadas.every(({ question }) => question.level === MAX_LEVEL)).toBe(true)
    expect(levelsAfter(jugadas).at(-1)).toBe(MIDDLE_LEVEL)
  })

  it('la última respuesta también cambia el nivel final', () => {
    const id = startAt(MAX_LEVEL)
    const { session } = playAnswers(id, [true, true, true, true, false, false]).at(-1).result
    expect(session).toMatchObject({
      status: SESSION_STATUS.COMPLETED,
      currentLevel: MIDDLE_LEVEL,
      finalLevel: MIDDLE_LEVEL,
    })
  })

  it('la práctica siguiente empieza en el nivel final y con las rachas en 0', () => {
    const { id } = start(seedTopicId())
    playAnswers(id, [true, true, true, false, true, true])
    const siguiente = start(seedTopicId())
    expect(siguiente.currentLevel).toBe(MIDDLE_LEVEL)
    expect(sessionRow(siguiente.id)).toMatchObject({ correct_streak: 0, wrong_streak: 0 })
  })

  it('una respuesta repetida (409) no suma a la racha ni cambia el nivel', () => {
    const { id } = start(seedTopicId())
    const { question } = play(id, STREAK_TO_LEVEL_UP - 1, STREAK_TO_LEVEL_UP - 1).at(-1)
    forcePendingExercise(id, question.exerciseId)
    const antes = sessionRow(id)
    const body = {
      exerciseId: question.exerciseId,
      chosenOption: optionFor(question.exerciseId, true),
    }
    expect(() => practice.answerQuestion(ANA, id, body)).toThrowError(ConflictError)
    expect(sessionRow(id)).toEqual(antes)
    expect(antes.correct_streak).toBe(STREAK_TO_LEVEL_UP - 1)
  })
})

describe('pertenencia (RN-09)', () => {
  it.each([
    ['getSession', (id) => practice.getSession(LUIS, id)],
    ['getNextQuestion', (id) => practice.getNextQuestion(LUIS, id)],
    ['answerQuestion', (id) => practice.answerQuestion(LUIS, id, {})],
  ])('%s de una sesión ajena → ForbiddenError', (_nombre, action) => {
    const { id } = start(seedTopicId())
    expect(() => action(id)).toThrowError(ForbiddenError)
  })

  it('getSession inexistente → NotFoundError', () => {
    expect(() => practice.getSession(ANA, NONEXISTENT_ID)).toThrowError(NotFoundError)
  })

  it('listSessions devuelve solo las propias', () => {
    const propia = start(seedTopicId())
    start(seedTopicId(), LUIS)
    expect(practice.listSessions(ANA, {}).map((session) => session.id)).toEqual([propia.id])
  })
})
