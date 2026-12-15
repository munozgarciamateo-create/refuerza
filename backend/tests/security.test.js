// Pruebas de los riesgos de docs/security-plan.md (R-01, R-02, R-03, R-05, R-06) y SE-01 a SE-04.
// Solo valores ficticios.
const express = require('express')
const request = require('supertest')
const jwt = require('jsonwebtoken')
const app = require('../src/app')
const { authenticate, authorize } = require('../src/middleware/auth')
const { notFound, errorHandler } = require('../src/middleware/error')
const { ConflictError } = require('../src/utils/errors')
const { validateExercise, assertValid, isValidUsername } = require('../src/utils/validators')
const {
  resolveJwtSecret,
  resolveSeedPasswords,
  resolveJwtExpiresIn,
} = require('../src/config')
const {
  MIN_JWT_SECRET_LENGTH,
  MIN_PASSWORD_LENGTH,
  MAX_JWT_EXPIRES_IN_SECONDS,
  MAX_JSON_BODY_BYTES,
  ROLES,
  JWT_ALGORITHM,
  EXERCISE_TEXT_MIN_LENGTH,
  EXERCISE_TEXT_MAX_LENGTH,
  EXPLANATION_MAX_LENGTH,
  OPTIONS_PER_EXERCISE,
  MIN_LEVEL,
} = require('../src/utils/constants')

const FILLER = 'x'

function textOfLength(length) {
  return FILLER.repeat(length)
}

describe('R-01: largo mínimo de JWT_SECRET', () => {
  it('R-01: arranca con una clave justo en el mínimo', () => {
    const secret = textOfLength(MIN_JWT_SECRET_LENGTH)
    expect(resolveJwtSecret({ JWT_SECRET: secret })).toBe(secret)
  })

  it('R-01: no arranca con una clave corta (uno menos que el mínimo)', () => {
    const env = { JWT_SECRET: textOfLength(MIN_JWT_SECRET_LENGTH - 1) }
    expect(() => resolveJwtSecret(env)).toThrowError('JWT_SECRET')
  })

  it.each([{}, { JWT_SECRET: '' }, { JWT_SECRET: '   ' }])(
    'R-01: no arranca con la clave vacía o ausente (%j)',
    (env) => {
      expect(() => resolveJwtSecret(env)).toThrowError('JWT_SECRET')
    },
  )

  it('R-01: el error no muestra la clave', () => {
    const secret = 'clave-ficticia-corta'
    let message = ''
    try {
      resolveJwtSecret({ JWT_SECRET: secret })
    } catch (error) {
      message = error.message
    }
    expect(message).toContain('JWT_SECRET')
    expect(message).not.toContain(secret)
  })
})

describe('R-02: largo mínimo de las contraseñas de la semilla', () => {
  const valid = textOfLength(MIN_PASSWORD_LENGTH)
  const short = textOfLength(MIN_PASSWORD_LENGTH - 1)

  it('R-02: acepta contraseñas justo en el mínimo', () => {
    const env = { SEED_TEACHER_PASSWORD: valid, SEED_STUDENT_PASSWORD: valid }
    expect(resolveSeedPasswords(env, true)).toEqual({ teacher: valid, student: valid })
  })

  it('R-02: no arranca si la contraseña docente es corta', () => {
    const env = { SEED_TEACHER_PASSWORD: short, SEED_STUDENT_PASSWORD: valid }
    expect(() => resolveSeedPasswords(env, true)).toThrowError('SEED_TEACHER_PASSWORD')
  })

  it('R-02: no arranca si la contraseña de estudiante es corta', () => {
    const env = { SEED_TEACHER_PASSWORD: valid, SEED_STUDENT_PASSWORD: short }
    expect(() => resolveSeedPasswords(env, true)).toThrowError('SEED_STUDENT_PASSWORD')
  })

  it('R-02: no arranca con contraseña vacía', () => {
    const env = { SEED_TEACHER_PASSWORD: '', SEED_STUDENT_PASSWORD: valid }
    expect(() => resolveSeedPasswords(env, true)).toThrowError('SEED_TEACHER_PASSWORD')
  })

  it('R-02: sin semilla no exige contraseñas', () => {
    expect(resolveSeedPasswords({ SEED_TEACHER_PASSWORD: short }, false)).toBeNull()
  })
})

describe('R-03: duración máxima de JWT_EXPIRES_IN (RNF-01)', () => {
  it.each(['2h', '120m', '7200', '7200s'])('R-03: acepta "%s" (justo en el tope de 2 horas)', (value) => {
    expect(resolveJwtExpiresIn({ JWT_EXPIRES_IN: value })).toBe(MAX_JWT_EXPIRES_IN_SECONDS)
  })

  it('R-03: acepta una duración menor al tope ("1h")', () => {
    expect(resolveJwtExpiresIn({ JWT_EXPIRES_IN: '1h' })).toBeLessThan(MAX_JWT_EXPIRES_IN_SECONDS)
  })

  it.each(['3h', '7201', '121m'])('R-03: no arranca con "%s" (más de 2 horas)', (value) => {
    expect(() => resolveJwtExpiresIn({ JWT_EXPIRES_IN: value })).toThrowError('JWT_EXPIRES_IN')
  })

  it.each(['abc', '2 horas', '0', '-1', '1.5h', '2d'])(
    'R-03: no arranca con un formato que no se entiende ("%s")',
    (value) => {
      expect(() => resolveJwtExpiresIn({ JWT_EXPIRES_IN: value })).toThrowError('JWT_EXPIRES_IN')
    },
  )

  it.each([{}, { JWT_EXPIRES_IN: '' }])('R-03: sin valor usa 2h por defecto (%j)', (env) => {
    expect(resolveJwtExpiresIn(env)).toBe(MAX_JWT_EXPIRES_IN_SECONDS)
  })
})

// JSON de exactamente `bytes` bytes (solo caracteres ASCII: 1 carácter = 1 byte).
function jsonOfBytes(bytes) {
  const prefix = '{"relleno":"'
  const suffix = '"}'
  return prefix + textOfLength(bytes - prefix.length - suffix.length) + suffix
}

function postJson(body, contentType = 'application/json') {
  return request(app).post('/api/health').set('Content-Type', contentType).send(body)
}

describe('R-05: tamaño máximo del cuerpo y errores 4xx de body-parser', () => {
  const TOO_LARGE_MESSAGE = 'El cuerpo de la petición es demasiado grande'

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('R-05: acepta un cuerpo justo en el límite', async () => {
    const res = await postJson(jsonOfBytes(MAX_JSON_BODY_BYTES))
    expect(res.status).not.toBe(413)
    expect(res.status).toBe(404)
  })

  it('R-05: rechaza un cuerpo demasiado grande con 413', async () => {
    const res = await postJson(jsonOfBytes(MAX_JSON_BODY_BYTES + 1))
    expect(res.status).toBe(413)
    expect(res.body).toEqual({ error: TOO_LARGE_MESSAGE })
    expect(res.text).not.toContain('at ')
  })

  it('R-05: rechaza un charset no soportado con 415', async () => {
    const res = await postJson('{"a":1}', 'application/json; charset=latin1')
    expect(res.status).toBe(415)
    expect(res.body).toEqual({ error: 'Tipo de contenido no soportado' })
  })

  it('R-05: el JSON mal formado sigue dando 400', async () => {
    const res = await postJson('{"login": "ana.q",')
    expect(res.status).toBe(400)
    expect(res.body).toEqual({ error: 'JSON inválido' })
  })

  it('R-05: un 4xx de body-parser no escribe stack en el log', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    await postJson(jsonOfBytes(MAX_JSON_BODY_BYTES + 1))
    await postJson('{"a":1}', 'application/json; charset=latin1')
    expect(spy).not.toHaveBeenCalled()
  })
})

describe('R-06: lista de permitidos del 409', () => {
  const MESSAGE = 'Ya tienes una práctica en curso de este tema'

  function conflictApp(extra) {
    const conflict = express()
    conflict.get('/conflict', () => {
      throw new ConflictError(MESSAGE, extra)
    })
    conflict.use(errorHandler)
    return conflict
  }

  it('R-06: el 409 muestra un campo permitido (sessionId)', async () => {
    const res = await request(conflictApp({ sessionId: 9 })).get('/conflict')
    expect(res.status).toBe(409)
    expect(res.body).toEqual({ error: MESSAGE, sessionId: 9 })
  })

  it('R-06: el 409 no muestra campos no permitidos', async () => {
    const extra = { sessionId: 9, userId: 3, passwordHash: 'hash-ficticio' }
    const res = await request(conflictApp(extra)).get('/conflict')
    expect(res.status).toBe(409)
    expect(res.body).toEqual({ error: MESSAGE, sessionId: 9 })
  })

  it('R-06: el extra no puede cambiar el campo error', async () => {
    const res = await request(conflictApp({ error: 'otro mensaje' })).get('/conflict')
    expect(res.status).toBe(409)
    expect(res.body).toEqual({ error: MESSAGE })
  })
})

describe('SE-04: cabeceras de seguridad de helmet', () => {
  it('SE-04: las respuestas traen las cabeceras de helmet', async () => {
    const res = await request(app).get('/api/health')
    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(res.headers['x-frame-options']).toBeDefined()
    expect(res.headers['x-powered-by']).toBeUndefined()
  })
})

// ---------------------------------------------------------------------------
// SE-01 a SE-03: piezas reales (authenticate, authorize, validadores y errorHandler)
// montadas en una app de prueba. Las rutas de abajo son SOLO del test: los endpoints
// reales (login, temas, sesiones, cursos) llegan en el Sprint 1.
// ---------------------------------------------------------------------------

const SECRET = process.env.JWT_SECRET
const TEACHER_ID = 1
const STUDENT_ID = 3
const SECONDS_IN_THE_PAST = 60
const MS_PER_SECOND = 1000
const INVALID_TOKEN = { error: 'Token inválido o expirado' }
const NO_TOKEN = { error: 'Token no proporcionado' }
const FORBIDDEN = { error: 'No tienes permiso para esta acción' }
const SQL_INJECTION = "' OR '1'='1"
const XSS_PAYLOAD = '<script>alert(1)</script>'
const ATTACK_PAYLOADS = [SQL_INJECTION, XSS_PAYLOAD]

function sign(payload, options = {}) {
  return jwt.sign(payload, SECRET, { algorithm: JWT_ALGORITHM, expiresIn: '1h', ...options })
}

function base64url(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url')
}

function bearer(token) {
  return `Bearer ${token}`
}

const teacherToken = () => sign({ sub: TEACHER_ID, role: ROLES.TEACHER })
const studentToken = () => sign({ sub: STUDENT_ID, role: ROLES.STUDENT })

function securityApp() {
  const testApp = express()
  testApp.use(express.json({ limit: MAX_JSON_BODY_BYTES }))
  testApp.get('/privada-docente', authenticate, authorize(ROLES.TEACHER), (req, res) => {
    res.json({ user: req.user })
  })
  testApp.post('/ejercicio-de-prueba', authenticate, authorize(ROLES.TEACHER), (req, res) => {
    assertValid(validateExercise(req.body))
    res.status(201).json({ statement: req.body.statement })
  })
  testApp.use(notFound)
  testApp.use(errorHandler)
  return testApp
}

function validExercise(overrides = {}) {
  return {
    topicId: 1,
    level: MIN_LEVEL,
    statement: 'Enunciado ficticio de prueba',
    explanation: 'Explicación ficticia de prueba',
    options: Array.from({ length: OPTIONS_PER_EXERCISE }, (_, i) => `Opción ficticia ${i}`),
    correctOption: 0,
    ...overrides,
  }
}

function expectNoLeak(res) {
  for (const detalle of ['jwt expired', 'invalid signature', 'jwt malformed', 'at ']) {
    expect(res.text).not.toContain(detalle)
  }
}

// SE-01 hoy: authenticate rechaza tokens malos con 401 y mensaje genérico.
// Queda para el Sprint 1: login real (POST /api/auth/login) con rate limit (R-07) y
// repetir estas pruebas con un token emitido por el login, no firmado a mano.
describe('SE-01: autenticación (token vencido o alterado → 401)', () => {
  const testApp = securityApp()

  function tamperedToken() {
    const [header, , signature] = studentToken().split('.')
    return `${header}.${base64url({ sub: STUDENT_ID, role: ROLES.TEACHER })}.${signature}`
  }

  function expiredToken() {
    const exp = Math.floor(Date.now() / MS_PER_SECOND) - SECONDS_IN_THE_PAST
    return jwt.sign({ sub: TEACHER_ID, role: ROLES.TEACHER, exp }, SECRET, { algorithm: JWT_ALGORITHM })
  }

  function noneAlgToken() {
    return `${base64url({ alg: 'none', typ: 'JWT' })}.${base64url({ sub: TEACHER_ID, role: ROLES.TEACHER })}.`
  }

  function otherSecretToken() {
    return jwt.sign({ sub: TEACHER_ID, role: ROLES.TEACHER }, 'otra-clave-ficticia-de-prueba')
  }

  it.each([
    ['token vencido', () => bearer(expiredToken()), INVALID_TOKEN],
    ['firma alterada (payload cambiado)', () => bearer(tamperedToken()), INVALID_TOKEN],
    ['firmado con otra clave', () => bearer(otherSecretToken()), INVALID_TOKEN],
    ['alg "none"', () => bearer(noneAlgToken()), INVALID_TOKEN],
    ['rol no válido', () => bearer(sign({ sub: TEACHER_ID, role: 'admin' })), INVALID_TOKEN],
    ['sin rol', () => bearer(sign({ sub: TEACHER_ID })), INVALID_TOKEN],
    ['sin "Bearer" (token suelto)', () => teacherToken(), NO_TOKEN],
    ['esquema Basic', () => 'Basic dXN1YXJpbzpjbGF2ZQ==', NO_TOKEN],
  ])('SE-01: %s → 401 con mensaje genérico', async (_caso, header, expected) => {
    const res = await request(testApp).get('/privada-docente').set('Authorization', header())
    expect(res.status).toBe(401)
    expect(res.body).toEqual(expected)
    expectNoLeak(res)
  })
})

// SE-02 hoy: authorize corta por rol con 403 antes de mirar los datos.
// Queda para el Sprint 1: verificar EN LA BASE que el recurso sea del usuario (RN-09, R-08):
// un docente no ve cursos ajenos y un estudiante solo ve sus propias sesiones.
describe('SE-02: RBAC (acción de otro rol → 403)', () => {
  const testApp = securityApp()

  it('SE-02: un estudiante en una ruta de docente → 403', async () => {
    const res = await request(testApp)
      .get('/privada-docente')
      .set('Authorization', bearer(studentToken()))
    expect(res.status).toBe(403)
    expect(res.body).toEqual(FORBIDDEN)
  })

  it('SE-02: un docente pasa y req.user es solo { id, role }', async () => {
    const res = await request(testApp)
      .get('/privada-docente')
      .set('Authorization', bearer(teacherToken()))
    expect(res.status).toBe(200)
    expect(res.body.user).toEqual({ id: TEACHER_ID, role: ROLES.TEACHER })
  })

  it('SE-02: el rol se revisa antes que los datos (403, sin detalles de validación)', async () => {
    const res = await request(testApp)
      .post('/ejercicio-de-prueba')
      .set('Authorization', bearer(studentToken()))
      .send({ statement: '' })
    expect(res.status).toBe(403)
    expect(res.body).toEqual(FORBIDDEN)
  })
})

// SE-03 hoy: la API real y los validadores nunca responden 500 ni stack ante inyección o XSS.
// Queda para el Sprint 1: mandar estas cargas a login, temas y sesiones reales (SQL siempre
// con `?` en models/) y comprobar que Vue las muestra con {{ }} y nunca con v-html (R-11).
describe('SE-03: inyección y XSS (→ 400 o neutralizado, nunca 500)', () => {
  const testApp = securityApp()

  function postExercise(body) {
    return request(testApp)
      .post('/ejercicio-de-prueba')
      .set('Authorization', bearer(teacherToken()))
      .send(body)
  }

  it.each(ATTACK_PAYLOADS)('SE-03: POST a la API real con "%s" → 404 genérico, sin 500', async (carga) => {
    const res = await request(app).post('/api/health').send({ login: carga, password: carga })
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Ruta no encontrada' })
    expect(res.text).not.toContain(carga)
    expect(res.text).not.toContain('at ')
  })

  it.each(ATTACK_PAYLOADS)('SE-03: GET /api/health?id="%s" → 200, sin 500', async (carga) => {
    const res = await request(app).get('/api/health').query({ id: carga })
    expect(res.status).toBe(200)
    expect(res.text).not.toContain(carga)
  })

  it.each(['topicId', 'level', 'correctOption'])(
    'SE-03: inyección en el campo numérico %s → 400 con detalle',
    async (campo) => {
      const res = await postExercise(validExercise({ [campo]: SQL_INJECTION }))
      expect(res.status).toBe(400)
      expect(res.body.error).toBe('Datos inválidos')
      expect(res.body.details).toEqual([expect.objectContaining({ field: campo })])
    },
  )

  it.each(ATTACK_PAYLOADS)('SE-03: "%s" como enunciado se guarda como texto (JSON, no HTML)', async (carga) => {
    const res = await postExercise(validExercise({ statement: carga }))
    expect(res.status).toBe(201)
    expect(res.headers['content-type']).toMatch(/application\/json/)
    expect(res.body).toEqual({ statement: carga })
  })

  it('SE-03: un enunciado demasiado largo → 400, nunca 500', async () => {
    const res = await postExercise(validExercise({ statement: textOfLength(EXERCISE_TEXT_MAX_LENGTH + 1) }))
    expect(res.status).toBe(400)
    expect(res.body).toEqual({
      error: 'Datos inválidos',
      details: [expect.objectContaining({ field: 'statement' })],
    })
  })

  it.each([
    ['vacío', ''],
    ['solo espacios', '   '],
    ['uno menos que el mínimo', textOfLength(EXERCISE_TEXT_MIN_LENGTH - 1)],
  ])('SE-03: el validador rechaza enunciado y explicación con texto %s', (_caso, texto) => {
    const fields = validateExercise(validExercise({ statement: texto, explanation: texto })).map(
      (detail) => detail.field,
    )
    expect(fields).toEqual(['statement', 'explanation'])
  })

  it('SE-03: el validador rechaza enunciado y explicación con uno más que su máximo', () => {
    const fields = validateExercise(
      validExercise({
        statement: textOfLength(EXERCISE_TEXT_MAX_LENGTH + 1),
        explanation: textOfLength(EXPLANATION_MAX_LENGTH + 1),
      }),
    ).map((detail) => detail.field)
    expect(fields).toEqual(['statement', 'explanation'])
  })

  it('SE-03: el validador acepta textos justo en el máximo', () => {
    const input = validExercise({
      statement: textOfLength(EXERCISE_TEXT_MAX_LENGTH),
      explanation: textOfLength(EXPLANATION_MAX_LENGTH),
    })
    expect(validateExercise(input)).toEqual([])
  })

  it.each(ATTACK_PAYLOADS)('SE-03: "%s" no es un nombre de usuario válido', (carga) => {
    expect(isValidUsername(carga)).toBe(false)
  })
})
