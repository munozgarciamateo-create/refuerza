// HU-08: integración de /api/courses/:id/students/:studentId/observations. Solo datos ficticios.
const request = require('supertest')
const app = require('../src/app')
const { ROLES, OBSERVATION_MAX_LENGTH } = require('../src/utils/constants')
const { NONEXISTENT_ID, userIdByLogin, tokenFor, courseIdOf } = require('./helpers/practice')
const {
  observationRows,
  clearObservations,
  databaseDump,
  copyLastObservationTo,
  setCreatedAt,
  setCourseTeacher,
} = require('./helpers/observations')

const ROSA_LOGIN = 'rosa.vargas@refuerza.test'
const JORGE_LOGIN = 'jorge.paz@refuerza.test'
const ROSA = tokenFor(ROSA_LOGIN, ROLES.TEACHER)
const JORGE = tokenFor(JORGE_LOGIN, ROLES.TEACHER)
const ANA = userIdByLogin('ana.q')
const LUIS = userIdByLogin('luis.m')
const COURSE = courseIdOf(ROSA_LOGIN)
const TEXT = 'Observación ficticia: participa más cuando trabaja en grupo'
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/

const urlOf = (courseId, studentId) =>
  `/api/courses/${courseId}/students/${studentId}/observations`

function list(studentId = ANA, { courseId = COURSE, token = ROSA } = {}) {
  return request(app).get(urlOf(courseId, studentId)).set('Authorization', `Bearer ${token}`)
}

function create(body, studentId = ANA, { courseId = COURSE, token = ROSA } = {}) {
  return request(app)
    .post(urlOf(courseId, studentId))
    .set('Authorization', `Bearer ${token}`)
    .send(body)
}

beforeEach(() => {
  clearObservations()
})

describe('POST observations', () => {
  it('201 solo con los campos del contrato', async () => {
    const res = await create({ text: TEXT })
    expect(res.status).toBe(201)
    expect(res.body).toEqual({
      observation: { id: expect.any(Number), text: TEXT, createdAt: expect.stringMatching(ISO_DATE) },
    })
  })

  it('en la base NO está el texto plano: ni en el registro ni en ninguna otra parte', async () => {
    await create({ text: TEXT })
    const [row] = observationRows()
    expect(row).toMatchObject({ student_id: ANA, teacher_id: userIdByLogin(ROSA_LOGIN) })
    expect(Buffer.isBuffer(row.ciphertext)).toBe(true)
    expect(row.ciphertext.toString('utf8')).not.toContain('ficticia')
    expect(databaseDump().includes(Buffer.from(TEXT))).toBe(false)
  })

  it('el mismo texto dos veces se guarda distinto (IV aleatorio por registro)', async () => {
    await create({ text: TEXT })
    await create({ text: TEXT })
    const [first, second] = observationRows()
    expect(first.iv.equals(second.iv)).toBe(false)
    expect(first.ciphertext.equals(second.ciphertext)).toBe(false)
  })

  it('quita los espacios de los extremos y conserva los saltos de línea', async () => {
    const res = await create({ text: '  línea 1\nlínea 2 \n' })
    expect(res.body.observation.text).toBe('línea 1\nlínea 2')
  })

  it('acepta el largo máximo, también con caracteres de varios bytes', async () => {
    const text = 'ñ'.repeat(OBSERVATION_MAX_LENGTH)
    const res = await create({ text })
    expect(res.status).toBe(201)
    expect(res.body.observation.text).toBe(text)
  })

  it.each([
    ['más largo que el máximo', { text: 'x'.repeat(OBSERVATION_MAX_LENGTH + 1) }],
    ['vacío', { text: '' }],
    ['solo espacios', { text: '  \n ' }],
    ['ausente', {}],
    ['que no es texto', { text: { $ne: null } }],
    ['numérico', { text: 12345 }],
  ])('un texto %s → 400 y no se guarda', async (_caso, body) => {
    const res = await create(body)
    expect(res.status).toBe(400)
    expect(res.body).toEqual({
      error: 'Datos inválidos',
      details: [{ field: 'text', message: `Debe tener entre 1 y ${OBSERVATION_MAX_LENGTH} caracteres` }],
    })
    expect(observationRows()).toHaveLength(0)
  })
})

describe('GET observations', () => {
  it('sin observaciones → lista vacía', async () => {
    const res = await list()
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ observations: [] })
  })

  it('descifradas, de la más reciente a la más antigua y solo las de ese estudiante', async () => {
    const newest = (await create({ text: 'Nota ficticia nueva' })).body.observation
    const oldest = (await create({ text: 'Nota ficticia vieja' })).body.observation
    setCreatedAt(newest.id, '2026-12-11 15:00:00')
    setCreatedAt(oldest.id, '2026-12-10 15:00:00')
    await create({ text: 'Nota ficticia de Luis' }, LUIS)

    const res = await list()
    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      observations: [
        { id: newest.id, text: 'Nota ficticia nueva', createdAt: '2026-12-11T15:00:00.000Z' },
        { id: oldest.id, text: 'Nota ficticia vieja', createdAt: '2026-12-10T15:00:00.000Z' },
      ],
    })
  })

  it('en el mismo segundo, primero la última escrita', async () => {
    for (const text of ['primera', 'segunda']) {
      const { body } = await create({ text })
      setCreatedAt(body.observation.id, '2026-12-10 15:00:00')
    }
    const { body } = await list()
    expect(body.observations.map(({ text }) => text)).toEqual(['segunda', 'primera'])
  })

  it('si el curso cambia de docente, el nuevo no ve las observaciones del anterior', async () => {
    await create({ text: TEXT })
    setCourseTeacher(COURSE, userIdByLogin(JORGE_LOGIN))
    const res = await list(ANA, { token: JORGE })
    setCourseTeacher(COURSE, userIdByLogin(ROSA_LOGIN))
    expect(res.status).toBe(200)
    expect(res.body.observations).toEqual([])
  })

  it('un registro copiado en la base a otro estudiante no se descifra', async () => {
    await create({ text: TEXT })
    copyLastObservationTo(LUIS)
    const res = await list(LUIS)
    expect(res.status).toBe(500)
    expect(res.body).toEqual({ error: 'Error interno del servidor' })
  })
})

describe.each([
  ['GET', (studentId, options) => list(studentId, options)],
  ['POST', (studentId, options) => create({ text: TEXT }, studentId, options)],
])('permisos e identificadores: %s', (method, send) => {
  afterEach(() => {
    expect(observationRows()).toHaveLength(0)
  })

  it('sin token → 401', async () => {
    const res = await request(app)[method.toLowerCase()](urlOf(COURSE, ANA))
    expect(res.status).toBe(401)
  })

  it('con rol estudiante → 403', async () => {
    const res = await send(ANA, { token: tokenFor('ana.q') })
    expect(res.status).toBe(403)
  })

  it('docente de otro curso → 403', async () => {
    expect((await send(ANA, { token: JORGE })).status).toBe(403)
  })

  it('estudiante de otro curso → 403', async () => {
    expect((await send(userIdByLogin('sofia.c'))).status).toBe(403)
  })

  it.each([
    ['curso inexistente', ANA, { courseId: NONEXISTENT_ID }, 'Curso no encontrado'],
    ['estudiante inexistente', NONEXISTENT_ID, {}, 'Estudiante no encontrado'],
    ['id de un docente', userIdByLogin(ROSA_LOGIN), {}, 'Estudiante no encontrado'],
  ])('%s → 404', async (_caso, studentId, options, error) => {
    const res = await send(studentId, options)
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error })
  })

  it.each([
    ['id', ANA, { courseId: 'abc' }],
    ['studentId', 'abc', {}],
  ])('%s mal formado → 400', async (field, studentId, options) => {
    const res = await send(studentId, options)
    expect(res.status).toBe(400)
    expect(res.body.details.map((detail) => detail.field)).toEqual([field])
  })
})

it('POST: la pertenencia se revisa antes que el texto (403, no 400)', async () => {
  const res = await create({ text: '' }, ANA, { token: JORGE })
  expect(res.status).toBe(403)
})
