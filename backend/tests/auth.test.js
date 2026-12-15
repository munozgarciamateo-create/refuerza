// HU-01a: POST /api/auth/login y GET /api/auth/me (docs/api.md §Autenticación, docs/dominio.md HU-01).
// Solo usuarios ficticios de la semilla; las contraseñas vienen de tests/setup.js.
const request = require('supertest')
const jwt = require('jsonwebtoken')
const app = require('../src/app')
const config = require('../src/config')
const { ROLES, JWT_ALGORITHM } = require('../src/utils/constants')
const { nextTestIp } = require('./helpers/ip')

const TEACHER_LOGIN = 'rosa.vargas@refuerza.test'
const STUDENT_LOGIN = 'ana.q'
const TEACHER_PASSWORD = process.env.SEED_TEACHER_PASSWORD
const STUDENT_PASSWORD = process.env.SEED_STUDENT_PASSWORD
const WRONG_PASSWORD = 'clave-ficticia-incorrecta'
const INVALID_CREDENTIALS = { error: 'Credenciales inválidas' }
const INVALID_DATA = 'Datos inválidos'

// Cada petición sale de una IP ficticia distinta: el límite de intentos (R-07) no cruza pruebas.
function postLogin(body) {
  return request(app).post('/api/auth/login').set('X-Forwarded-For', nextTestIp()).send(body)
}

function getMe(authorization) {
  const req = request(app).get('/api/auth/me')
  return authorization ? req.set('Authorization', authorization) : req
}

describe('POST /api/auth/login: flujo normal (HU-01)', () => {
  it('un docente entra con su email y recibe { token, user } solo con campos públicos', async () => {
    const res = await postLogin({ login: TEACHER_LOGIN, password: TEACHER_PASSWORD })
    expect(res.status).toBe(200)
    expect(typeof res.body.token).toBe('string')
    expect(res.body.user).toEqual({
      id: expect.any(Number),
      role: ROLES.TEACHER,
      displayName: 'Prof. Rosa Vargas',
      email: TEACHER_LOGIN,
    })
  })

  it('un estudiante entra con su username y recibe { token, user } solo con campos públicos', async () => {
    const res = await postLogin({ login: STUDENT_LOGIN, password: STUDENT_PASSWORD })
    expect(res.status).toBe(200)
    expect(res.body.user).toEqual({
      id: expect.any(Number),
      role: ROLES.STUDENT,
      displayName: 'Ana Q.',
      username: STUDENT_LOGIN,
      courseId: expect.any(Number),
    })
  })

  it('el token es HS256, lleva solo { sub, role } y dura config.jwtExpiresIn', async () => {
    const res = await postLogin({ login: STUDENT_LOGIN, password: STUDENT_PASSWORD })
    const decoded = jwt.decode(res.body.token, { complete: true })
    expect(decoded.header.alg).toBe(JWT_ALGORITHM)
    expect(Object.keys(decoded.payload).sort()).toEqual(['exp', 'iat', 'role', 'sub'])
    expect(decoded.payload.sub).toBe(res.body.user.id)
    expect(decoded.payload.role).toBe(ROLES.STUDENT)
    expect(decoded.payload.exp - decoded.payload.iat).toBe(config.jwtExpiresIn)
  })

  it('el email se compara sin distinguir mayúsculas', async () => {
    const res = await postLogin({ login: TEACHER_LOGIN.toUpperCase(), password: TEACHER_PASSWORD })
    expect(res.status).toBe(200)
    expect(res.body.user.email).toBe(TEACHER_LOGIN)
  })
})

describe('POST /api/auth/login: credenciales incorrectas (mismo mensaje, 401)', () => {
  it('contraseña incorrecta → 401 "Credenciales inválidas"', async () => {
    const res = await postLogin({ login: STUDENT_LOGIN, password: WRONG_PASSWORD })
    expect(res.status).toBe(401)
    expect(res.body).toEqual(INVALID_CREDENTIALS)
  })

  it('usuario inexistente → 401 con el mismo cuerpo', async () => {
    const res = await postLogin({ login: 'no.existe', password: WRONG_PASSWORD })
    expect(res.status).toBe(401)
    expect(res.body).toEqual(INVALID_CREDENTIALS)
  })

  it('la contraseña de otro rol no sirve (docente con la clave de estudiante)', async () => {
    const res = await postLogin({ login: TEACHER_LOGIN, password: STUDENT_PASSWORD })
    expect(res.status).toBe(401)
    expect(res.body).toEqual(INVALID_CREDENTIALS)
  })
})

describe('POST /api/auth/login: datos faltantes o mal formados → 400', () => {
  it.each([
    ['sin login', { password: WRONG_PASSWORD }, ['login']],
    ['sin password', { login: STUDENT_LOGIN }, ['password']],
    ['cuerpo vacío', {}, ['login', 'password']],
    ['textos vacíos', { login: '', password: '' }, ['login', 'password']],
    ['solo espacios', { login: '   ', password: '   ' }, ['login', 'password']],
    ['login como objeto ({ $ne: null })', { login: { $ne: null }, password: WRONG_PASSWORD }, ['login']],
    ['password como número', { login: STUDENT_LOGIN, password: 12345678 }, ['password']],
  ])('%s → 400 "Datos inválidos" con details', async (_caso, body, campos) => {
    const res = await postLogin(body)
    expect(res.status).toBe(400)
    expect(res.body.error).toBe(INVALID_DATA)
    expect(res.body.details.map((detail) => detail.field)).toEqual(campos)
  })
})

describe('GET /api/auth/me', () => {
  it('con el token del login → 200 { user } igual al del login', async () => {
    const login = await postLogin({ login: STUDENT_LOGIN, password: STUDENT_PASSWORD })
    const res = await getMe(`Bearer ${login.body.token}`)
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ user: login.body.user })
  })

  it('funciona también para un docente', async () => {
    const login = await postLogin({ login: TEACHER_LOGIN, password: TEACHER_PASSWORD })
    const res = await getMe(`Bearer ${login.body.token}`)
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ user: login.body.user })
  })

  it('sin token → 401 "Token no proporcionado"', async () => {
    const res = await getMe()
    expect(res.status).toBe(401)
    expect(res.body).toEqual({ error: 'Token no proporcionado' })
  })

  it('con un token basura → 401 "Token inválido o expirado"', async () => {
    const res = await getMe('Bearer no-es-un-jwt')
    expect(res.status).toBe(401)
    expect(res.body).toEqual({ error: 'Token inválido o expirado' })
  })
})

describe('RN-01: no hay registro público', () => {
  it('POST /api/auth/register → 404', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ login: 'nuevo.usuario', password: WRONG_PASSWORD })
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Ruta no encontrada' })
  })
})
