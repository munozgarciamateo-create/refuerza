// HU-06 y HU-09: crear cuentas y reiniciar contraseñas (docs/api.md §Estudiantes). Solo datos ficticios.
const request = require('supertest')
const bcrypt = require('bcryptjs')
const app = require('../src/app')
const {
  MIN_PASSWORD_LENGTH,
  TEMP_PASSWORD_LENGTH,
  UNAMBIGUOUS_CHARACTERS,
} = require('../src/utils/constants')
const { nextTestIp } = require('./helpers/ip')
const {
  NONEXISTENT_ID,
  userIdByLogin,
  createTeacher,
  createStudent,
  userRow,
  countUsers,
} = require('./helpers/practice')

const INITIAL_PASSWORD = 'clave-ficticia-inicial'
const VALID = { displayName: 'Carla R.', username: 'carla.r', password: INITIAL_PASSWORD }

let teacher
let usernameCounter = 0

beforeEach(() => {
  teacher = createTeacher()
})

function nextUsername() {
  usernameCounter += 1
  return `nuevo.${usernameCounter}`
}

function post(path, body) {
  return request(app)
    .post(`/api/courses${path}`)
    .set('Authorization', `Bearer ${teacher.token}`)
    .send(body)
}

const create = (body, courseId = teacher.courseId) => post(`/${courseId}/students`, body)
const reset = (studentId, courseId = teacher.courseId) =>
  post(`/${courseId}/students/${studentId}/password-reset`)

function login(username, password) {
  return request(app)
    .post('/api/auth/login')
    .set('X-Forwarded-For', nextTestIp())
    .send({ login: username, password })
}

describe('POST /courses/:id/students (HU-06)', () => {
  it('201 con el estudiante, solo con los campos del contrato, y puede entrar', async () => {
    const res = await create({ ...VALID, displayName: '  Carla R. ' })
    expect(res.status).toBe(201)
    expect(res.body).toEqual({
      student: {
        id: expect.any(Number),
        role: 'student',
        displayName: 'Carla R.',
        username: 'carla.r',
        courseId: teacher.courseId,
      },
    })
    const entered = await login('carla.r', INITIAL_PASSWORD)
    expect(entered.status).toBe(200)
    expect(entered.body.user).toEqual(res.body.student)
  })

  it('la contraseña se guarda solo con bcrypt', async () => {
    const res = await create({ ...VALID, username: nextUsername() })
    const { password_hash: hash } = userRow(res.body.student.id)
    expect(hash).not.toContain(INITIAL_PASSWORD)
    expect(await bcrypt.compare(INITIAL_PASSWORD, hash)).toBe(true)
  })

  it('ignora role, email y courseId enviados en el cuerpo', async () => {
    const res = await create({
      ...VALID,
      username: nextUsername(),
      role: 'teacher',
      email: 'intruso@refuerza.test',
      courseId: NONEXISTENT_ID,
    })
    expect(res.status).toBe(201)
    expect(userRow(res.body.student.id)).toMatchObject({
      role: 'student',
      email: null,
      course_id: teacher.courseId,
    })
  })

  it.each([
    ['sin cuerpo', undefined, ['displayName', 'username', 'password']],
    ['nombre completo en vez de inicial', { ...VALID, displayName: 'Carla Rojas' }, ['displayName']],
    ['usuario con mayúsculas', { ...VALID, username: 'Carla.R' }, ['username']],
    ['usuario corto', { ...VALID, username: 'car' }, ['username']],
    ['un correo como usuario', { ...VALID, username: 'carla@x.test' }, ['username']],
    ['clave corta', { ...VALID, password: 'x'.repeat(MIN_PASSWORD_LENGTH - 1) }, ['password']],
    ['clave como objeto', { ...VALID, password: { $ne: null } }, ['password']],
  ])('%s → 400 y no se guarda nada', async (_caso, body, fields) => {
    const before = countUsers()
    const res = await create(body)
    expect(res.status).toBe(400)
    expect(res.body.error).toBe('Datos inválidos')
    expect(res.body.details.map((detail) => detail.field)).toEqual(fields)
    expect(countUsers()).toBe(before)
  })

  it('un usuario que ya existe, aunque sea de otro curso → 409', async () => {
    const res = await create({ ...VALID, username: 'ana.q' })
    expect(res.status).toBe(409)
    expect(res.body).toEqual({ error: 'Ese nombre de usuario ya existe' })
  })

  it('dos altas simultáneas con el mismo usuario → una 201 y una 409', async () => {
    const body = { ...VALID, username: nextUsername() }
    const responses = await Promise.all([create(body), create(body)])
    expect(responses.map((res) => res.status).sort()).toEqual([201, 409])
  })

  it('curso inexistente → 404; id mal formado → 400', async () => {
    const missing = await create(VALID, NONEXISTENT_ID)
    expect(missing.status).toBe(404)
    expect(missing.body).toEqual({ error: 'Curso no encontrado' })
    const invalid = await create(VALID, 'abc')
    expect(invalid.status).toBe(400)
    expect(invalid.body.details.map((detail) => detail.field)).toEqual(['id'])
  })
})

describe('POST /courses/:id/students/:studentId/password-reset (HU-09)', () => {
  it('la clave anterior deja de servir y la temporal sí entra', async () => {
    const username = nextUsername()
    const { body } = await create({ ...VALID, username })
    const res = await reset(body.student.id)
    expect(res.status).toBe(200)
    expect(res.headers['cache-control']).toBe('no-store')

    const { temporaryPassword } = res.body
    expect(temporaryPassword).toHaveLength(TEMP_PASSWORD_LENGTH)
    expect([...temporaryPassword].every((char) => UNAMBIGUOUS_CHARACTERS.includes(char))).toBe(true)

    expect((await login(username, INITIAL_PASSWORD)).status).toBe(401)
    expect((await login(username, temporaryPassword)).status).toBe(200)
    expect(userRow(body.student.id).password_hash).not.toContain(temporaryPassword)
  })

  it('cada reinicio genera una clave distinta y no cambia a otros estudiantes', async () => {
    const studentId = createStudent(teacher.courseId, 'Eva P.')
    const classmate = createStudent(teacher.courseId, 'Leo T.')
    const before = userRow(classmate)
    const first = await reset(studentId)
    const second = await reset(studentId)
    expect(first.body.temporaryPassword).not.toBe(second.body.temporaryPassword)
    expect(userRow(classmate)).toEqual(before)
  })

  it.each([
    ['inexistente', () => NONEXISTENT_ID],
    ['que es un docente', () => userIdByLogin('rosa.vargas@refuerza.test')],
  ])('un id %s → 404', async (_caso, idOf) => {
    const res = await reset(idOf())
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Estudiante no encontrado' })
  })

  it('studentId mal formado → 400', async () => {
    const res = await reset('abc')
    expect(res.status).toBe(400)
    expect(res.body.details.map((detail) => detail.field)).toEqual(['studentId'])
  })
})
