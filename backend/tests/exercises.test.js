// HU-05: crear, editar, publicar y archivar ejercicios (docs/api.md §Ejercicios). Solo datos ficticios.
const request = require('supertest')
const app = require('../src/app')
const {
  MIN_LEVEL,
  MAX_LEVEL,
  EXERCISE_TEXT_MIN_LENGTH,
  EXERCISE_TEXT_MAX_LENGTH,
  EXPLANATION_MAX_LENGTH,
  OPTION_MAX_LENGTH,
  OPTIONS_PER_EXERCISE,
  MIN_PUBLISHED_TO_PRACTICE,
  EXERCISE_STATUS,
} = require('../src/utils/constants')
const {
  NONEXISTENT_ID,
  createTeacher,
  createTopic,
  levelsOf,
  optionFor,
  resetPractice,
  tokenFor,
} = require('./helpers/practice')
const {
  buildExercise,
  callExercises,
  createDraft,
  createPublished,
  exerciseRow,
  countExercises,
  breakStatement,
} = require('./helpers/exercises')

const INVALID = 'Datos inválidos'
// Tres bytes por carácter: el peor caso de un texto normal en UTF-8.
const wideText = (length, last = '€') => '€'.repeat(length - 1) + last

let token

beforeEach(() => {
  token = createTeacher().token
})

const call = (method, path, body) => callExercises(method, token, path, body)
const fieldsOf = (res) => res.body.details.map((detail) => detail.field)
const idsOf = (res) => res.body.exercises.map((exercise) => exercise.id)

describe('POST /exercises', () => {
  it('201 en draft, solo con los campos del contrato y sin espacios en los extremos', async () => {
    const res = await call(
      'post',
      '',
      buildExercise({ statement: '  Enunciado ficticio  ', options: [' a ', 'b', 'c', 'd'] }),
    )
    expect(res.status).toBe(201)
    expect(res.body).toEqual({
      exercise: {
        ...buildExercise({ statement: 'Enunciado ficticio', options: ['a', 'b', 'c', 'd'] }),
        id: expect.any(Number),
        status: EXERCISE_STATUS.DRAFT,
        createdBy: expect.any(Number),
      },
    })
  })

  it('ignora id, status y createdBy enviados en el cuerpo', async () => {
    const res = await call(
      'post',
      '',
      buildExercise({ id: NONEXISTENT_ID, status: EXERCISE_STATUS.PUBLISHED, createdBy: 1 }),
    )
    const { exercise } = res.body
    expect(exercise.status).toBe(EXERCISE_STATUS.DRAFT)
    expect(exercise.id).not.toBe(NONEXISTENT_ID)
    expect(exercise.createdBy).not.toBe(1)
  })

  it('acepta todos los textos en su máximo, aunque cada carácter ocupe 3 bytes (cabe en 5 KB)', async () => {
    const res = await call(
      'post',
      '',
      buildExercise({
        level: MAX_LEVEL,
        statement: wideText(EXERCISE_TEXT_MAX_LENGTH),
        explanation: wideText(EXPLANATION_MAX_LENGTH),
        options: ['a', 'b', 'c', 'd'].map((last) => wideText(OPTION_MAX_LENGTH, last)),
      }),
    )
    expect(res.status).toBe(201)
  })

  it.each([
    ['topicId de texto', { topicId: '1' }, 'topicId'],
    ['nivel bajo el mínimo', { level: MIN_LEVEL - 1 }, 'level'],
    ['nivel sobre el máximo', { level: MAX_LEVEL + 1 }, 'level'],
    ['enunciado corto', { statement: 'x'.repeat(EXERCISE_TEXT_MIN_LENGTH - 1) }, 'statement'],
    ['enunciado largo', { statement: 'x'.repeat(EXERCISE_TEXT_MAX_LENGTH + 1) }, 'statement'],
    ['explicación larga', { explanation: 'x'.repeat(EXPLANATION_MAX_LENGTH + 1) }, 'explanation'],
    ['tres opciones', { options: ['a', 'b', 'c'] }, 'options'],
    ['opción vacía', { options: ['a', 'b', 'c', ' '] }, 'options'],
    ['opciones repetidas', { options: ['a', 'b', 'c', ' a '] }, 'options'],
    ['opción larga', { options: ['a', 'b', 'c', 'x'.repeat(OPTION_MAX_LENGTH + 1)] }, 'options'],
    ['opción que no es texto', { options: ['a', 'b', 'c', { x: 1 }] }, 'options'],
    ['correcta fuera de rango', { correctOption: OPTIONS_PER_EXERCISE }, 'correctOption'],
    ['sin correcta', { correctOption: undefined }, 'correctOption'],
  ])('%s → 400 y no se guarda nada', async (_caso, overrides, field) => {
    const before = countExercises()
    const res = await call('post', '', buildExercise(overrides))
    expect(res.status).toBe(400)
    expect(res.body.error).toBe(INVALID)
    expect(fieldsOf(res)).toEqual([field])
    expect(countExercises()).toBe(before)
  })

  it('sin cuerpo → 400 con todos los campos', async () => {
    const res = await call('post', '')
    expect(res.status).toBe(400)
    expect(fieldsOf(res).sort()).toEqual(Object.keys(buildExercise()).sort())
  })

  it('tema inexistente → 404', async () => {
    const res = await call('post', '', buildExercise({ topicId: NONEXISTENT_ID }))
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Tema no encontrado' })
  })
})

describe('GET /exercises', () => {
  it('lista solo los míos, del más reciente al más antiguo', async () => {
    expect((await call('get')).body).toEqual({ exercises: [] })
    const first = await createDraft(token)
    const second = await createDraft(token)
    const res = await call('get')
    expect(res.status).toBe(200)
    expect(res.body.exercises).toEqual([second, first])
  })

  it('filtra por tema y por estado', async () => {
    const topicId = createTopic([])
    const draft = await createDraft(token, { topicId })
    const published = await createPublished(token, { topicId })
    const other = await createDraft(token)

    expect(idsOf(await call('get', `?topicId=${topicId}`))).toEqual([published.id, draft.id])
    expect(idsOf(await call('get', '?status=draft'))).toEqual([other.id, draft.id])
    expect(idsOf(await call('get', `?topicId=${topicId}&status=published`))).toEqual([published.id])
  })

  it.each([
    ['?topicId=abc', 'topicId'],
    ['?status=borrado', 'status'],
    ['?status=draft&status=published', 'status'],
  ])('%s → 400', async (query, field) => {
    const res = await call('get', query)
    expect(res.status).toBe(400)
    expect(fieldsOf(res)).toEqual([field])
  })

  it('un tema inexistente en el filtro → 404', async () => {
    expect((await call('get', `?topicId=${NONEXISTENT_ID}`)).status).toBe(404)
  })
})

describe('GET /exercises/topics', () => {
  it('incluye los temas que todavía no se pueden practicar, también sin ejercicios', async () => {
    const emptyId = createTopic([])
    const smallId = createTopic(levelsOf(MIN_PUBLISHED_TO_PRACTICE - 1))
    const res = await call('get', '/topics')
    expect(res.status).toBe(200)
    const find = (id) => res.body.topics.find((topic) => topic.id === id)
    expect(find(emptyId)).toEqual({
      id: emptyId,
      subject: 'science',
      name: expect.any(String),
      publishedCount: 0,
    })
    expect(find(smallId).publishedCount).toBe(MIN_PUBLISHED_TO_PRACTICE - 1)
  })
})

describe('GET /exercises/:id', () => {
  it('200 con mi ejercicio; inexistente → 404; mal formado → 400', async () => {
    const exercise = await createDraft(token)
    const res = await call('get', `/${exercise.id}`)
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ exercise })

    const missing = await call('get', `/${NONEXISTENT_ID}`)
    expect(missing.status).toBe(404)
    expect(missing.body).toEqual({ error: 'Ejercicio no encontrado' })
    expect(fieldsOf(await call('get', '/abc'))).toEqual(['id'])
  })
})

describe('PATCH /exercises/:id', () => {
  it('cambia solo los campos enviados', async () => {
    const draft = await createDraft(token)
    const res = await call('patch', `/${draft.id}`, {
      level: MAX_LEVEL,
      status: EXERCISE_STATUS.PUBLISHED,
      createdBy: 1,
    })
    expect(res.status).toBe(200)
    expect(res.body.exercise).toEqual({ ...draft, level: MAX_LEVEL })
  })

  it.each([
    ['dato inválido', { statement: 'corto' }, 400],
    ['null no cuenta como "no enviado"', { explanation: null }, 400],
    ['tema inexistente', { topicId: NONEXISTENT_ID }, 404],
  ])('%s → no cambia nada', async (_caso, changes, status) => {
    const draft = await createDraft(token)
    const before = exerciseRow(draft.id)
    expect((await call('patch', `/${draft.id}`, changes)).status).toBe(status)
    expect(exerciseRow(draft.id)).toEqual(before)
  })

  it('publicado o archivado → 409 y no cambia (RN-03)', async () => {
    const { id } = await createPublished(token)
    for (const status of [EXERCISE_STATUS.PUBLISHED, EXERCISE_STATUS.ARCHIVED]) {
      if (status === EXERCISE_STATUS.ARCHIVED) await call('patch', `/${id}/archive`)
      const before = exerciseRow(id)
      const res = await call('patch', `/${id}`, { level: MAX_LEVEL })
      expect(res.status).toBe(409)
      expect(res.body).toEqual({ error: 'Solo se puede editar un ejercicio sin publicar' })
      expect(exerciseRow(id)).toEqual(before)
    }
  })
})

describe('PATCH /exercises/:id/publish y /archive (RN-03)', () => {
  it('draft → published → archived', async () => {
    const draft = await createDraft(token)
    const published = await call('patch', `/${draft.id}/publish`)
    expect(published.status).toBe(200)
    expect(published.body.exercise).toEqual({ ...draft, status: EXERCISE_STATUS.PUBLISHED })
    const archived = await call('patch', `/${draft.id}/archive`)
    expect(archived.status).toBe(200)
    expect(archived.body.exercise).toEqual({ ...draft, status: EXERCISE_STATUS.ARCHIVED })
  })

  it('cualquier otra transición → 409 y no cambia', async () => {
    const { id } = await createDraft(token)
    async function expectConflict(action) {
      const before = exerciseRow(id)
      expect((await call('patch', `/${id}/${action}`)).status).toBe(409)
      expect(exerciseRow(id)).toEqual(before)
    }
    await expectConflict('archive')
    await call('patch', `/${id}/publish`)
    await expectConflict('publish')
    await call('patch', `/${id}/archive`)
    await expectConflict('archive')
    await expectConflict('publish')
  })

  it('publicar vuelve a revisar RN-02: un borrador inválido → 400 y sigue en draft', async () => {
    const { id } = await createDraft(token)
    breakStatement(id)
    const res = await call('patch', `/${id}/publish`)
    expect(res.status).toBe(400)
    expect(fieldsOf(res)).toEqual(['statement'])
    expect(exerciseRow(id).status).toBe(EXERCISE_STATUS.DRAFT)
  })

  it('inexistente → 404; mal formado → 400', async () => {
    for (const action of ['publish', 'archive']) {
      expect((await call('patch', `/${NONEXISTENT_ID}/${action}`)).status).toBe(404)
      expect((await call('patch', `/abc/${action}`)).status).toBe(400)
    }
  })
})

describe('Solo los publicados entran en la práctica (RN-03, RN-04, RN-05)', () => {
  function student(method, path, body) {
    const call = request(app)[method](`/api${path}`)
    return call.set('Authorization', `Bearer ${tokenFor('ana.q')}`).send(body)
  }

  beforeEach(resetPractice)

  it('el tema se ofrece al publicar el quinto y un borrador nunca sale como pregunta', async () => {
    const topicId = createTopic(levelsOf(MIN_PUBLISHED_TO_PRACTICE - 1))
    const isOffered = async () =>
      (await student('get', '/topics')).body.topics.some((topic) => topic.id === topicId)

    const forgotten = await createDraft(token, { topicId })
    const last = await createDraft(token, { topicId })
    expect(await isOffered()).toBe(false)
    await call('patch', `/${last.id}/publish`)
    expect(await isOffered()).toBe(true)

    const started = await student('post', '/practice-sessions', { topicId })
    const { id, total } = started.body.session
    expect(total).toBe(MIN_PUBLISHED_TO_PRACTICE)
    const seen = []
    for (let i = 0; i < total; i += 1) {
      const { question } = (await student('get', `/practice-sessions/${id}/next`)).body
      seen.push(question.exerciseId)
      await student('post', `/practice-sessions/${id}/answers`, {
        exerciseId: question.exerciseId,
        chosenOption: optionFor(question.exerciseId, true),
      })
    }
    expect(seen).toContain(last.id)
    expect(seen).not.toContain(forgotten.id)

    await call('patch', `/${last.id}/archive`)
    expect(await isOffered()).toBe(false)
  })

  it('una pregunta ya entregada se puede responder aunque se archive', async () => {
    const topicId = createTopic([])
    for (let i = 0; i < MIN_PUBLISHED_TO_PRACTICE; i += 1) await createPublished(token, { topicId })
    const { id } = (await student('post', '/practice-sessions', { topicId })).body.session
    const { question } = (await student('get', `/practice-sessions/${id}/next`)).body
    await call('patch', `/${question.exerciseId}/archive`)
    const res = await student('post', `/practice-sessions/${id}/answers`, {
      exerciseId: question.exerciseId,
      chosenOption: 0,
    })
    expect(res.status).toBe(200)
  })
})
