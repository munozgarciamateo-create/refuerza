// Pruebas de los riesgos de docs/security-plan.md (R-01, R-02, R-03, R-05, R-06, R-07, R-08, R-09, R-10, R-13, R-14) y SE-01 a SE-04.
// Solo valores ficticios.
const express = require('express')
const request = require('supertest')
const jwt = require('jsonwebtoken')
const app = require('../src/app')
const config = require('../src/config')
const { nextTestIp } = require('./helpers/ip')
const practiceHelper = require('./helpers/practice')
const {
  observationRows,
  clearObservations,
  databaseDump,
  tamperLastObservation,
} = require('./helpers/observations')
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
  MAX_FAILED_LOGINS_PER_ACCOUNT,
  MAX_FAILED_LOGINS_PER_IP,
  MAX_PASSWORD_RESETS_PER_TEACHER,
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
// montadas en una app de prueba, y además los endpoints reales de /api/auth (HU-01a).
// Las sesiones de práctica reales (HU-02a) y los cursos del docente (HU-03a) se prueban al final.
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

// SE-01: authenticate rechaza tokens malos con 401 y mensaje genérico. Más abajo se repite
// con un token emitido por el login real sobre GET /api/auth/me.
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
// Que un estudiante solo use sus propias sesiones se prueba al final, con las rutas reales (HU-02a).
// Queda para HU-03: verificar EN LA BASE que un docente no vea cursos ajenos (RN-09, R-08).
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

// SE-03: la API real y los validadores nunca responden 500 ni stack ante inyección o XSS.
// Más abajo, las mismas cargas contra el login real. Queda para el Sprint 1: temas y sesiones
// reales y comprobar que Vue las muestra con {{ }} y nunca con v-html (R-11).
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

// ---------------------------------------------------------------------------
// HU-01a: login real (POST /api/auth/login y GET /api/auth/me). Cada prueba usa su propia
// IP ficticia en X-Forwarded-For (TRUST_PROXY_HOPS=1 en tests/setup.js), así los contadores
// del límite de intentos (R-07) no se mezclan entre pruebas.
// ---------------------------------------------------------------------------

const STUDENT_LOGIN = 'ana.q'
const TEACHER_LOGIN = 'rosa.vargas@refuerza.test'
const STUDENT_PASSWORD = process.env.SEED_STUDENT_PASSWORD
const TEACHER_PASSWORD = process.env.SEED_TEACHER_PASSWORD
const WRONG_PASSWORD = 'clave-ficticia-incorrecta'
const INVALID_CREDENTIALS = { error: 'Credenciales inválidas' }
const TOO_MANY_ATTEMPTS = { error: 'Demasiados intentos. Espera unos minutos.' }
const RATE_LIMIT_TEST_TIMEOUT_MS = 30000

function loginFrom(ip, body) {
  return request(app).post('/api/auth/login').set('X-Forwarded-For', ip).send(body)
}

async function failLogins(ip, login, times) {
  const statuses = []
  for (let i = 0; i < times; i += 1) {
    const res = await loginFrom(ip, { login, password: WRONG_PASSWORD })
    statuses.push(res.status)
  }
  return statuses
}

function repeated(status, times) {
  return Array.from({ length: times }, () => status)
}

describe('R-07: límite de intentos de login', () => {
  it('R-07: el intento siguiente a MAX_FAILED_LOGINS_PER_ACCOUNT fallos a la misma cuenta → 429', async () => {
    const ip = nextTestIp()
    const statuses = await failLogins(ip, STUDENT_LOGIN, MAX_FAILED_LOGINS_PER_ACCOUNT)
    expect(statuses).toEqual(repeated(401, MAX_FAILED_LOGINS_PER_ACCOUNT))

    const blocked = await loginFrom(ip, { login: STUDENT_LOGIN, password: WRONG_PASSWORD })
    expect(blocked.status).toBe(429)
    expect(blocked.body).toEqual(TOO_MANY_ATTEMPTS)
  })

  it('R-07: con la cuenta bloqueada, incluso la contraseña correcta da 429', async () => {
    const ip = nextTestIp()
    await failLogins(ip, STUDENT_LOGIN, MAX_FAILED_LOGINS_PER_ACCOUNT)
    const res = await loginFrom(ip, { login: STUDENT_LOGIN, password: STUDENT_PASSWORD })
    expect(res.status).toBe(429)
    expect(res.body).toEqual(TOO_MANY_ATTEMPTS)
    expect(res.body.token).toBeUndefined()
  })

  it('R-07: la misma cuenta en mayúsculas cuenta como la misma (login normalizado)', async () => {
    const ip = nextTestIp()
    await failLogins(ip, TEACHER_LOGIN, MAX_FAILED_LOGINS_PER_ACCOUNT)
    const res = await loginFrom(ip, { login: TEACHER_LOGIN.toUpperCase(), password: WRONG_PASSWORD })
    expect(res.status).toBe(429)
  })

  it('R-07: bloquear una cuenta no bloquea a otra cuenta desde la misma IP (aula con una sola IP)', async () => {
    const ip = nextTestIp()
    await failLogins(ip, STUDENT_LOGIN, MAX_FAILED_LOGINS_PER_ACCOUNT)
    const other = await loginFrom(ip, { login: 'luis.m', password: STUDENT_PASSWORD })
    expect(other.status).toBe(200)
  })

  it('R-07: la misma cuenta desde otra IP no está bloqueada', async () => {
    await failLogins(nextTestIp(), STUDENT_LOGIN, MAX_FAILED_LOGINS_PER_ACCOUNT)
    const res = await loginFrom(nextTestIp(), { login: STUDENT_LOGIN, password: WRONG_PASSWORD })
    expect(res.status).toBe(401)
  })

  it(
    'R-07: muchos fallos a cuentas distintas desde la misma IP → 429 tras MAX_FAILED_LOGINS_PER_IP',
    async () => {
      const ip = nextTestIp()
      const statuses = []
      for (let i = 0; i < MAX_FAILED_LOGINS_PER_IP; i += 1) {
        const res = await loginFrom(ip, { login: `cuenta.ficticia.${i}`, password: WRONG_PASSWORD })
        statuses.push(res.status)
      }
      expect(statuses).toEqual(repeated(401, MAX_FAILED_LOGINS_PER_IP))

      const blocked = await loginFrom(ip, { login: 'otra.cuenta.ficticia', password: WRONG_PASSWORD })
      expect(blocked.status).toBe(429)
      expect(blocked.body).toEqual(TOO_MANY_ATTEMPTS)
    },
    RATE_LIMIT_TEST_TIMEOUT_MS,
  )

  it('R-07: un login correcto no cuenta como fallo', async () => {
    const ip = nextTestIp()
    const successes = []
    for (let i = 0; i <= MAX_FAILED_LOGINS_PER_ACCOUNT; i += 1) {
      const res = await loginFrom(ip, { login: STUDENT_LOGIN, password: STUDENT_PASSWORD })
      successes.push(res.status)
    }
    expect(successes).toEqual(repeated(200, MAX_FAILED_LOGINS_PER_ACCOUNT + 1))

    const failures = await failLogins(ip, STUDENT_LOGIN, MAX_FAILED_LOGINS_PER_ACCOUNT)
    expect(failures).toEqual(repeated(401, MAX_FAILED_LOGINS_PER_ACCOUNT))
  })

  it('R-07: el 429 trae cabeceras RateLimit estándar y no muestra stack', async () => {
    const ip = nextTestIp()
    await failLogins(ip, STUDENT_LOGIN, MAX_FAILED_LOGINS_PER_ACCOUNT)
    const res = await loginFrom(ip, { login: STUDENT_LOGIN, password: WRONG_PASSWORD })
    expect(res.status).toBe(429)
    expect(res.headers.ratelimit).toBeDefined()
    expect(res.text).not.toContain('at ')
  })
})

describe('R-07: sin proxy (TRUST_PROXY_HOPS = 0) no se puede falsificar la IP', () => {
  const NO_PROXY_HOPS = 0

  beforeEach(() => {
    app.set('trust proxy', NO_PROXY_HOPS)
  })

  afterEach(() => {
    app.set('trust proxy', config.trustProxyHops)
  })

  it('R-07: cambiar X-Forwarded-For en cada intento NO salta el límite', async () => {
    const login = 'sin.proxy.ficticio'
    const statuses = []
    for (let i = 0; i < MAX_FAILED_LOGINS_PER_ACCOUNT; i += 1) {
      const res = await loginFrom(nextTestIp(), { login, password: WRONG_PASSWORD })
      statuses.push(res.status)
    }
    expect(statuses).toEqual(repeated(401, MAX_FAILED_LOGINS_PER_ACCOUNT))

    const blocked = await loginFrom(nextTestIp(), { login, password: WRONG_PASSWORD })
    expect(blocked.status).toBe(429)
    expect(blocked.body).toEqual(TOO_MANY_ATTEMPTS)
  })
})

async function realToken(login = STUDENT_LOGIN, password = STUDENT_PASSWORD) {
  const res = await loginFrom(nextTestIp(), { login, password })
  expect(res.status).toBe(200)
  return res.body.token
}

function getMe(token) {
  return request(app).get('/api/auth/me').set('Authorization', bearer(token))
}

describe('SE-01 (real): token del login vencido o alterado en GET /api/auth/me → 401', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('SE-01: el token recién emitido funciona', async () => {
    const res = await getMe(await realToken())
    expect(res.status).toBe(200)
  })

  it('SE-01: payload alterado (estudiante → teacher) con la firma original → 401', async () => {
    const [header, payload, signature] = (await realToken()).split('.')
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString())
    const forged = `${header}.${base64url({ ...claims, role: ROLES.TEACHER })}.${signature}`
    const res = await getMe(forged)
    expect(res.status).toBe(401)
    expect(res.body).toEqual(INVALID_TOKEN)
    expectNoLeak(res)
  })

  it('SE-01: el token del login vencido (pasado jwtExpiresIn) → 401', async () => {
    const token = await realToken()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(Date.now() + (config.jwtExpiresIn + 1) * MS_PER_SECOND)
    const res = await getMe(token)
    expect(res.status).toBe(401)
    expect(res.body).toEqual(INVALID_TOKEN)
    expectNoLeak(res)
  })
})

describe('SE-03 (real): inyección y XSS en POST /api/auth/login → 401 o 400, nunca 500', () => {
  it.each([
    ['login', (carga) => ({ login: carga, password: WRONG_PASSWORD })],
    ['password', (carga) => ({ login: STUDENT_LOGIN, password: carga })],
    ['login y password', (carga) => ({ login: carga, password: carga })],
  ])('SE-03: cargas de ataque en %s', async (_campo, buildBody) => {
    for (const carga of ATTACK_PAYLOADS) {
      const res = await loginFrom(nextTestIp(), buildBody(carga))
      expect([400, 401]).toContain(res.status)
      expect(res.body).toEqual(INVALID_CREDENTIALS)
      expect(res.text).not.toContain(carga)
      expect(res.text).not.toContain('at ')
    }
  })

  it('SE-03: inyección de operador ({ "$ne": null }) → 400, nunca 500', async () => {
    const res = await loginFrom(nextTestIp(), { login: { $ne: null }, password: { $ne: null } })
    expect(res.status).toBe(400)
    expect(res.body.error).toBe('Datos inválidos')
  })
})

describe('R-10: la API nunca devuelve passwordHash', () => {
  const FORBIDDEN_FIELDS = ['passwordHash', 'password_hash', 'password']
  const BCRYPT_PREFIX = '$2'

  function expectNoSecrets(res) {
    for (const field of FORBIDDEN_FIELDS) {
      expect(res.text).not.toContain(`"${field}"`)
    }
    expect(res.text).not.toContain(BCRYPT_PREFIX)
  }

  it.each([
    ['docente', TEACHER_LOGIN, TEACHER_PASSWORD],
    ['estudiante', STUDENT_LOGIN, STUDENT_PASSWORD],
  ])('R-10: login y /me de un %s no traen el hash', async (_rol, login, password) => {
    const res = await loginFrom(nextTestIp(), { login, password })
    expect(res.status).toBe(200)
    expectNoSecrets(res)

    const me = await getMe(res.body.token)
    expect(me.status).toBe(200)
    expectNoSecrets(me)
  })

  it('R-10: el token lleva solo { sub, role } (sin nombre, curso ni hash)', async () => {
    const payload = jwt.decode(await realToken())
    expect(Object.keys(payload).sort()).toEqual(['exp', 'iat', 'role', 'sub'])
  })
})

// ---------------------------------------------------------------------------
// HU-02a: práctica real (/api/practice-sessions) con tokens del login real.
// ---------------------------------------------------------------------------

const PRACTICE_URL = '/api/practice-sessions'
const OTHER_STUDENT_LOGIN = 'luis.m'

function practiceApi(token) {
  const authorization = bearer(token)
  return {
    get: (path) => request(app).get(`${PRACTICE_URL}${path}`).set('Authorization', authorization),
    post: (path, body) =>
      request(app).post(`${PRACTICE_URL}${path}`).set('Authorization', authorization).send(body),
  }
}

// Ana con una sesión en curso y su primera pregunta pendiente.
async function pendingPractice() {
  practiceHelper.resetPractice()
  const ana = practiceApi(await realToken())
  const started = await ana.post('', { topicId: practiceHelper.seedTopicId() })
  expect(started.status).toBe(201)
  const sessionId = started.body.session.id
  const next = await ana.get(`/${sessionId}/next`)
  expect(next.status).toBe(200)
  return { ana, sessionId, started, next, exerciseId: next.body.question.exerciseId }
}

describe('SE-02 (real) / R-08: nadie usa la sesión de práctica de otro', () => {
  const SESSION_ACTIONS = [
    ['GET /:id', (api, { sessionId }) => api.get(`/${sessionId}`)],
    ['GET /:id/next', (api, { sessionId }) => api.get(`/${sessionId}/next`)],
    [
      'POST /:id/answers',
      (api, { sessionId, exerciseId }) =>
        api.post(`/${sessionId}/answers`, { exerciseId, chosenOption: 0 }),
    ],
    ['POST /:id/answers con cuerpo inválido', (api, { sessionId }) => api.post(`/${sessionId}/answers`, {})],
  ]
  const INTRUDERS = [
    ['otro estudiante', OTHER_STUDENT_LOGIN, STUDENT_PASSWORD],
    ['un docente', TEACHER_LOGIN, TEACHER_PASSWORD],
  ]

  describe.each(INTRUDERS)('%s', (_quien, login, password) => {
    it.each(SESSION_ACTIONS)('R-08: %s de una sesión ajena → 403 y nada cambia', async (_ruta, act) => {
      const practice = await pendingPractice()
      const antes = practiceHelper.sessionRow(practice.sessionId)

      const res = await act(practiceApi(await realToken(login, password)), practice)
      expect(res.status).toBe(403)
      expect(res.body).toEqual(FORBIDDEN)
      expect(practiceHelper.sessionRow(practice.sessionId)).toEqual(antes)
      expect(practiceHelper.attemptRows(practice.sessionId)).toEqual([])
    })
  })

  it('R-08: /mine de otro estudiante no muestra la sesión ajena', async () => {
    await pendingPractice()
    const luis = practiceApi(await realToken(OTHER_STUDENT_LOGIN))
    const res = await luis.get('/mine')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ sessions: [] })
  })
})

describe('R-09: la respuesta correcta no se ve antes de responder', () => {
  const ANSWER_KEYS = ['correctOption', 'correct_option', 'explanation']

  function expectNoAnswer(res, exerciseId) {
    for (const key of ANSWER_KEYS) {
      expect(res.text).not.toContain(`"${key}"`)
    }
    expect(res.text).not.toContain(practiceHelper.answerKey(exerciseId).explanation)
  }

  it('R-09: ni al empezar, ni en /next, ni en GET de la sesión, ni en /mine', async () => {
    const { ana, sessionId, started, next, exerciseId } = await pendingPractice()
    const session = await ana.get(`/${sessionId}`)
    const mine = await ana.get('/mine')
    expect([session.status, mine.status]).toEqual([200, 200])
    for (const res of [started, next, session, mine]) {
      expectNoAnswer(res, exerciseId)
    }
  })

  it('R-09: responder una pregunta que no es la actual → 409, sin revelar su respuesta', async () => {
    const { ana, sessionId, exerciseId } = await pendingPractice()
    const otherId = practiceHelper.otherExerciseId(exerciseId)
    const res = await ana.post(`/${sessionId}/answers`, { exerciseId: otherId, chosenOption: 0 })
    expect(res.status).toBe(409)
    expectNoAnswer(res, otherId)
    expect(practiceHelper.attemptRows(sessionId)).toEqual([])
  })

  it('R-09: doble respuesta simultánea → una sola gana (200 y 409) y un solo intento', async () => {
    const { ana, sessionId, exerciseId } = await pendingPractice()
    const responses = await Promise.all(
      [0, 1].map((chosenOption) => ana.post(`/${sessionId}/answers`, { exerciseId, chosenOption })),
    )
    expect(responses.map((res) => res.status).sort()).toEqual([200, 409])
    expectNoAnswer(
      responses.find((res) => res.status === 409),
      exerciseId,
    )
    expect(practiceHelper.attemptRows(sessionId)).toHaveLength(1)
    expect(practiceHelper.sessionRow(sessionId).answered_count).toBe(1)
  })

  it('RN-04: doble inicio simultáneo → una sola sesión (201 y 409)', async () => {
    practiceHelper.resetPractice()
    const ana = practiceApi(await realToken())
    const body = { topicId: practiceHelper.seedTopicId() }
    const responses = await Promise.all([ana.post('', body), ana.post('', body)])
    expect(responses.map((res) => res.status).sort()).toEqual([201, 409])
  })
})

describe('SE-03 (real): inyección y XSS en la práctica → 400, nunca 500', () => {
  it.each(ATTACK_PAYLOADS)('SE-03: "%s" en :id, topicId y exerciseId', async (carga) => {
    const { ana, sessionId } = await pendingPractice()
    const encoded = encodeURIComponent(carga)
    const responses = await Promise.all([
      ana.get(`/${encoded}`),
      ana.get(`/${encoded}/next`),
      ana.post(`/${encoded}/answers`, { exerciseId: 1, chosenOption: 0 }),
      ana.get(`/mine?topicId=${encoded}`),
      ana.post('', { topicId: carga }),
      ana.post(`/${sessionId}/answers`, { exerciseId: carga, chosenOption: carga }),
    ])
    for (const res of responses) {
      expect(res.status).toBe(400)
      expect(res.body.error).toBe('Datos inválidos')
      expect(res.text).not.toContain(carga)
    }
  })
})

// ---------------------------------------------------------------------------
// HU-03a: panel del docente (/api/courses) con tokens del login real.
// Rosa dicta 3ro A (Ana y Luis); Jorge dicta 4to B (Sofía).
// ---------------------------------------------------------------------------

const OTHER_TEACHER_LOGIN = 'jorge.paz@refuerza.test'
const OTHER_COURSE_STUDENT_LOGIN = 'sofia.c'

const rosaToken = () => realToken(TEACHER_LOGIN, TEACHER_PASSWORD)
const jorgeToken = () => realToken(OTHER_TEACHER_LOGIN, TEACHER_PASSWORD)

function getCourses(token, path) {
  return request(app).get(`/api/courses${path}`).set('Authorization', bearer(token))
}

function panelIds() {
  return {
    rosaCourse: practiceHelper.courseIdOf(TEACHER_LOGIN),
    jorgeCourse: practiceHelper.courseIdOf(OTHER_TEACHER_LOGIN),
    ana: practiceHelper.userIdByLogin(STUDENT_LOGIN),
    sofia: practiceHelper.userIdByLogin(OTHER_COURSE_STUDENT_LOGIN),
  }
}

const detailPath = (courseId, studentId) => `/${courseId}/students/${studentId}/practice-sessions`

describe('SE-02 (real) / R-08: un docente solo ve sus cursos y sus estudiantes', () => {
  function expectForbidden(res) {
    expect(res.status).toBe(403)
    expect(res.body).toEqual(FORBIDDEN)
  }

  it('R-08: /mine muestra solo los cursos del docente del token', async () => {
    const { rosaCourse, jorgeCourse } = panelIds()
    const rosa = await getCourses(await rosaToken(), '/mine')
    const jorge = await getCourses(await jorgeToken(), '/mine')
    expect(rosa.body.courses.map((course) => course.id)).toEqual([rosaCourse])
    expect(jorge.body.courses.map((course) => course.id)).toEqual([jorgeCourse])
  })

  it('R-08: el progreso de un curso ajeno → 403', async () => {
    expectForbidden(await getCourses(await jorgeToken(), `/${panelIds().rosaCourse}/progress`))
  })

  it('R-08: el detalle de un estudiante en un curso ajeno → 403', async () => {
    const { rosaCourse, ana } = panelIds()
    expectForbidden(await getCourses(await jorgeToken(), detailPath(rosaCourse, ana)))
  })

  it('R-08: un estudiante ajeno pedido desde el curso propio → 403', async () => {
    const { rosaCourse, sofia } = panelIds()
    expectForbidden(await getCourses(await rosaToken(), detailPath(rosaCourse, sofia)))
  })

  it('R-08: en un curso ajeno da 403 exista o no el estudiante (no se puede averiguar)', async () => {
    const path = detailPath(panelIds().rosaCourse, practiceHelper.NONEXISTENT_ID)
    expectForbidden(await getCourses(await jorgeToken(), path))
  })

  it('R-08: el progreso del curso propio no incluye estudiantes de otro curso', async () => {
    const { rosaCourse, sofia } = panelIds()
    const res = await getCourses(await rosaToken(), `/${rosaCourse}/progress`)
    expect(res.status).toBe(200)
    expect(res.body.students.map((student) => student.id)).not.toContain(sofia)
  })

  it.each([
    ['/mine', () => '/mine'],
    ['/:id/progress', ({ rosaCourse }) => `/${rosaCourse}/progress`],
    ['su propio detalle', ({ rosaCourse, ana }) => detailPath(rosaCourse, ana)],
  ])('R-08: un estudiante en %s → 403', async (_ruta, path) => {
    expectForbidden(await getCourses(await realToken(), path(panelIds())))
  })
})

describe('R-10: el panel muestra del estudiante solo id y displayName', () => {
  const PRIVATE_KEYS = ['username', 'email', 'passwordHash', 'password_hash', 'password', 'role', 'createdAt']

  function expectNoPrivateData(res) {
    expect(res.status).toBe(200)
    for (const key of PRIVATE_KEYS) {
      expect(res.text).not.toContain(`"${key}"`)
    }
    expect(res.text).not.toContain(STUDENT_LOGIN)
    expect(res.text).not.toContain('$2')
  }

  it('R-10: cursos y progreso', async () => {
    const token = await rosaToken()
    expectNoPrivateData(await getCourses(token, '/mine'))

    const progress = await getCourses(token, `/${panelIds().rosaCourse}/progress`)
    expectNoPrivateData(progress)
    expect(progress.body.students.length).toBeGreaterThan(0)
    for (const student of progress.body.students) {
      expect(Object.keys(student).sort()).toEqual(['displayName', 'id', 'needsReinforcement', 'topics'])
    }
  })

  it('R-10: detalle de prácticas, sin preguntas ni respuestas', async () => {
    await pendingPractice()
    const { rosaCourse, ana } = panelIds()
    const res = await getCourses(await rosaToken(), detailPath(rosaCourse, ana))
    expectNoPrivateData(res)
    expect(res.body.student).toEqual({ id: ana, displayName: 'Ana Q.' })
    expect(res.body.sessions).toHaveLength(1)
    for (const key of ['correctOption', 'explanation', 'chosenOption', 'statement']) {
      expect(res.text).not.toContain(`"${key}"`)
    }
  })
})

describe('SE-03 (real): inyección y XSS en el panel del docente → 400, nunca 500', () => {
  it.each(ATTACK_PAYLOADS)('SE-03: "%s" en :id, :studentId y topicId', async (carga) => {
    const token = await rosaToken()
    const { rosaCourse, ana } = panelIds()
    const encoded = encodeURIComponent(carga)
    const responses = await Promise.all([
      getCourses(token, `/${encoded}/progress`),
      getCourses(token, `/${rosaCourse}/progress?topicId=${encoded}`),
      getCourses(token, detailPath(encoded, ana)),
      getCourses(token, detailPath(rosaCourse, encoded)),
    ])
    for (const res of responses) {
      expect(res.status).toBe(400)
      expect(res.body.error).toBe('Datos inválidos')
      expect(res.text).not.toContain(carga)
    }
  })
})

// ---------------------------------------------------------------------------
// HU-06 y HU-09: crear cuentas y reiniciar contraseñas. Cada prueba usa un docente nuevo
// para no compartir el contador de reinicios (R-14).
// ---------------------------------------------------------------------------

const studentsPath = (courseId) => `/${courseId}/students`
const resetPath = (courseId, studentId) => `/${courseId}/students/${studentId}/password-reset`
const NEW_STUDENT_PASSWORD = 'clave-ficticia-inicial'

function postCourses(token, path, body) {
  return request(app).post(`/api/courses${path}`).set('Authorization', bearer(token)).send(body)
}

function newStudentBody(username) {
  return { displayName: 'Carla R.', username, password: NEW_STUDENT_PASSWORD }
}

describe('SE-02 (real) / R-08: un docente solo crea cuentas y reinicia claves en sus cursos', () => {
  function expectForbidden(res) {
    expect(res.status).toBe(403)
    expect(res.body).toEqual(FORBIDDEN)
  }

  it('R-08: crear una cuenta en un curso ajeno → 403 y no se guarda nada', async () => {
    const { token } = practiceHelper.createTeacher()
    const before = practiceHelper.countUsers()
    expectForbidden(
      await postCourses(token, studentsPath(panelIds().rosaCourse), newStudentBody('ajeno.r')),
    )
    expect(practiceHelper.countUsers()).toBe(before)
  })

  it('R-08: en un curso ajeno da 403 antes de revisar los datos', async () => {
    const { token } = practiceHelper.createTeacher()
    expectForbidden(await postCourses(token, studentsPath(panelIds().rosaCourse), {}))
  })

  it('R-08: un estudiante no crea cuentas ni reinicia claves, ni la suya → 403', async () => {
    const { rosaCourse, ana } = panelIds()
    const token = await realToken()
    const { password_hash: before } = practiceHelper.userRow(ana)
    expectForbidden(await postCourses(token, studentsPath(rosaCourse), newStudentBody('carla.x')))
    expectForbidden(await postCourses(token, resetPath(rosaCourse, ana)))
    expect(practiceHelper.userRow(ana).password_hash).toBe(before)
  })

  it.each([
    ['en el curso ajeno', ({ rosaCourse }) => rosaCourse],
    ['pedido desde el curso propio', (_ids, ownCourse) => ownCourse],
  ])('R-08: reiniciar la clave de un estudiante ajeno %s → 403 y no cambia', async (_caso, courseOf) => {
    const ids = panelIds()
    const { token, courseId } = practiceHelper.createTeacher()
    const { password_hash: before } = practiceHelper.userRow(ids.ana)
    expectForbidden(await postCourses(token, resetPath(courseOf(ids, courseId), ids.ana)))
    expect(practiceHelper.userRow(ids.ana).password_hash).toBe(before)
  })

  it('sin token → 401 en las dos rutas', async () => {
    const { rosaCourse, ana } = panelIds()
    for (const path of [studentsPath(rosaCourse), resetPath(rosaCourse, ana)]) {
      const res = await request(app).post(`/api/courses${path}`).send({})
      expect(res.status).toBe(401)
    }
  })
})

describe('R-10: crear y reiniciar nunca devuelven el hash', () => {
  it('R-10: solo salen los campos permitidos', async () => {
    const { token, courseId } = practiceHelper.createTeacher()
    const created = await postCourses(token, studentsPath(courseId), newStudentBody('sin.hash'))
    expect(created.status).toBe(201)
    const reset = await postCourses(token, resetPath(courseId, created.body.student.id))
    expect(reset.status).toBe(200)
    expect(Object.keys(reset.body)).toEqual(['temporaryPassword'])
    for (const res of [created, reset]) {
      expect(res.text).not.toMatch(/password_?hash/i)
      expect(res.text).not.toContain('$2')
    }
    expect(created.text).not.toContain(NEW_STUDENT_PASSWORD)
  })
})

describe('R-14: límite de reinicios de contraseña por docente', () => {
  it(
    'R-14: al superar MAX_PASSWORD_RESETS_PER_TEACHER → 429, la clave no cambia y otro docente sí puede',
    async () => {
      const teacher = practiceHelper.createTeacher()
      const studentId = practiceHelper.createStudent(teacher.courseId, 'Eva P.')
      const statuses = []
      for (let i = 0; i < MAX_PASSWORD_RESETS_PER_TEACHER; i += 1) {
        const res = await postCourses(teacher.token, resetPath(teacher.courseId, studentId))
        statuses.push(res.status)
      }
      expect(statuses).toEqual(repeated(200, MAX_PASSWORD_RESETS_PER_TEACHER))

      const { password_hash: before } = practiceHelper.userRow(studentId)
      // Cambiar de IP no sirve: el contador es del docente.
      const blocked = await postCourses(
        teacher.token,
        resetPath(teacher.courseId, studentId),
      ).set('X-Forwarded-For', nextTestIp())
      expect(blocked.status).toBe(429)
      expect(blocked.body).toEqual(TOO_MANY_ATTEMPTS)
      expect(practiceHelper.userRow(studentId).password_hash).toBe(before)

      const other = practiceHelper.createTeacher()
      const otherStudent = practiceHelper.createStudent(other.courseId, 'Leo T.')
      const allowed = await postCourses(other.token, resetPath(other.courseId, otherStudent))
      expect(allowed.status).toBe(200)
    },
    RATE_LIMIT_TEST_TIMEOUT_MS,
  )

  it('R-14: los intentos fallidos también cuentan', async () => {
    const { token, courseId } = practiceHelper.createTeacher()
    const path = resetPath(courseId, practiceHelper.NONEXISTENT_ID)
    const statuses = []
    for (let i = 0; i <= MAX_PASSWORD_RESETS_PER_TEACHER; i += 1) {
      statuses.push((await postCourses(token, path)).status)
    }
    expect(statuses).toEqual([...repeated(404, MAX_PASSWORD_RESETS_PER_TEACHER), 429])
  })
})

describe('SE-03 (real): inyección y XSS al crear y reiniciar → 400, nunca 500', () => {
  it.each(ATTACK_PAYLOADS)('SE-03: "%s" en la URL y en los datos', async (carga) => {
    const { token, courseId } = practiceHelper.createTeacher()
    const before = practiceHelper.countUsers()
    const encoded = encodeURIComponent(carga)
    const responses = await Promise.all([
      postCourses(token, studentsPath(encoded), newStudentBody('carga.url')),
      postCourses(token, studentsPath(courseId), { ...newStudentBody('carga.nombre'), displayName: carga }),
      postCourses(token, studentsPath(courseId), newStudentBody(carga)),
      postCourses(token, resetPath(encoded, 1)),
      postCourses(token, resetPath(courseId, encoded)),
    ])
    for (const res of responses) {
      expect(res.status).toBe(400)
      expect(res.body.error).toBe('Datos inválidos')
      expect(res.text).not.toContain(carga)
    }
    expect(practiceHelper.countUsers()).toBe(before)
  })
})

// ---------------------------------------------------------------------------
// HU-08: observaciones privadas cifradas. Textos ficticios.
// ---------------------------------------------------------------------------

const observationsPath = (courseId, studentId) => `/${courseId}/students/${studentId}/observations`

function postObservation(token, path, text) {
  return request(app)
    .post(`/api/courses${path}`)
    .set('Authorization', bearer(token))
    .send({ text })
}

describe('R-08: observaciones solo del docente sobre sus estudiantes', () => {
  const CASES = [
    ['un curso ajeno', jorgeToken, ({ rosaCourse, ana }) => observationsPath(rosaCourse, ana)],
    [
      'un estudiante ajeno desde el curso propio',
      rosaToken,
      ({ rosaCourse, sofia }) => observationsPath(rosaCourse, sofia),
    ],
    [
      'sus propias observaciones, siendo estudiante',
      () => realToken(),
      ({ rosaCourse, ana }) => observationsPath(rosaCourse, ana),
    ],
  ]

  it.each(CASES)('R-08: %s → 403 al leer y al escribir, y no se guarda nada', async (_caso, getToken, path) => {
    const before = observationRows().length
    const token = await getToken()
    const url = path(panelIds())
    for (const res of [await getCourses(token, url), await postObservation(token, url, 'Nota ficticia')]) {
      expect(res.status).toBe(403)
      expect(res.body).toEqual(FORBIDDEN)
    }
    expect(observationRows()).toHaveLength(before)
  })
})

describe('R-13: las observaciones se guardan cifradas', () => {
  const SECRET_TEXT = 'Observación ficticia: se distrae en fracciones'

  it('R-13: el texto plano no está en la base ni el cifrado en la API', async () => {
    const token = await rosaToken()
    const { rosaCourse, ana } = panelIds()
    const path = observationsPath(rosaCourse, ana)
    const created = await postObservation(token, path, SECRET_TEXT)
    expect(created.status).toBe(201)

    expect(databaseDump().includes(Buffer.from(SECRET_TEXT))).toBe(false)

    const row = observationRows().at(-1)
    const list = await getCourses(token, path)
    for (const res of [created, list]) {
      for (const secret of [row.ciphertext, row.iv, row.auth_tag]) {
        expect(res.text).not.toContain(secret.toString('base64'))
        expect(res.text).not.toContain(secret.toString('hex'))
      }
      expect(res.text).not.toMatch(/ciphertext|authTag|auth_tag|"iv"|"type":"Buffer"/)
    }
  })

  it('R-13: un registro alterado → 500 genérico, sin detalles del cifrado', async () => {
    const token = await rosaToken()
    const { rosaCourse, ana } = panelIds()
    const path = observationsPath(rosaCourse, ana)
    await postObservation(token, path, SECRET_TEXT)
    tamperLastObservation()

    const res = await getCourses(token, path)
    clearObservations()
    expect(res.status).toBe(500)
    expect(res.body).toEqual({ error: 'Error interno del servidor' })
  })
})

describe('SE-03 (real): inyección y XSS en las observaciones', () => {
  it.each(ATTACK_PAYLOADS)('SE-03: "%s" da 400 en los ids y en el texto queda literal', async (carga) => {
    const token = await rosaToken()
    const { rosaCourse, ana } = panelIds()
    const encoded = encodeURIComponent(carga)
    for (const path of [observationsPath(encoded, ana), observationsPath(rosaCourse, encoded)]) {
      expect((await getCourses(token, path)).status).toBe(400)
      expect((await postObservation(token, path, 'Nota ficticia')).status).toBe(400)
    }
    const res = await postObservation(token, observationsPath(rosaCourse, ana), carga)
    expect(res.status).toBe(201)
    expect(res.type).toBe('application/json')
    expect(res.body.observation.text).toBe(carga)
  })
})

// ---------------------------------------------------------------------------
// HU-05: ejercicios del docente.
// ---------------------------------------------------------------------------

const exerciseHelper = require('./helpers/exercises')
const { MIN_PUBLISHED_TO_PRACTICE } = require('../src/utils/constants')

const { callExercises, buildExercise, createDraft, createPublished, exerciseRow } = exerciseHelper

// Todas las rutas sobre un ejercicio existente.
const exerciseRoutes = (id) => [
  ['get', `/${id}`],
  ['patch', `/${id}`, { level: MIN_LEVEL }],
  ['patch', `/${id}/publish`],
  ['patch', `/${id}/archive`],
]

describe('SE-02 (real) / R-08: un docente solo usa los ejercicios que creó', () => {
  it('R-08: un ejercicio ajeno → 403 en todas las rutas, sin cambios y fuera de mi lista', async () => {
    const author = practiceHelper.createTeacher()
    const { token } = practiceHelper.createTeacher()
    for (const create of [createDraft, createPublished]) {
      const { id } = await create(author.token)
      const before = exerciseRow(id)
      for (const [method, path, body] of exerciseRoutes(id)) {
        const res = await callExercises(method, token, path, body)
        expect(res.status).toBe(403)
        expect(res.body).toEqual(FORBIDDEN)
      }
      expect(exerciseRow(id)).toEqual(before)
    }
    expect((await callExercises('get', token)).body).toEqual({ exercises: [] })
  })

  it('R-08 / R-09: un estudiante → 403 en todas las rutas; sin token → 401', async () => {
    const { id } = await createPublished(practiceHelper.createTeacher().token)
    const studentRealToken = await realToken()
    const before = exerciseHelper.countExercises()
    const routes = [
      ['get', ''],
      ['get', '/topics'],
      ['post', '', buildExercise()],
      ...exerciseRoutes(id),
    ]
    for (const [method, path, body] of routes) {
      const forbidden = await callExercises(method, studentRealToken, path, body)
      expect(forbidden.status).toBe(403)
      expect(forbidden.body).toEqual(FORBIDDEN)
      expect((await callExercises(method, null, path, body)).status).toBe(401)
    }
    expect(exerciseHelper.countExercises()).toBe(before)
    expect(exerciseRow(id).status).toBe('published')
  })

  it('un token de una cuenta que ya no existe no crea ejercicios → 401', async () => {
    const token = sign({ sub: practiceHelper.NONEXISTENT_ID, role: ROLES.TEACHER })
    expect((await callExercises('post', token, '', buildExercise())).status).toBe(401)
  })
})

describe('R-09: un ejercicio creado por el docente no muestra su respuesta antes de tiempo', () => {
  it('R-09: la pregunta llega sin correctOption ni explanation', async () => {
    practiceHelper.resetPractice()
    const { token } = practiceHelper.createTeacher()
    const topicId = practiceHelper.createTopic([])
    const explanation = 'Motivo ficticio que no debe verse'
    for (let i = 0; i < MIN_PUBLISHED_TO_PRACTICE; i += 1)
      await createPublished(token, { topicId, explanation })

    const auth = bearer(await realToken())
    const started = await request(app)
      .post('/api/practice-sessions')
      .set('Authorization', auth)
      .send({ topicId })
    const res = await request(app)
      .get(`/api/practice-sessions/${started.body.session.id}/next`)
      .set('Authorization', auth)
    expect(res.status).toBe(200)
    expect(res.text).not.toMatch(/correct_?option/i)
    expect(res.text).not.toContain('explanation')
    expect(res.text).not.toContain(explanation)
  })
})

describe('SE-03 (real): inyección y XSS en los ejercicios', () => {
  it.each(ATTACK_PAYLOADS)('SE-03: "%s" en :id y en los filtros → 400', async (carga) => {
    const { token } = practiceHelper.createTeacher()
    const encoded = encodeURIComponent(carga)
    const routes = [
      ...exerciseRoutes(encoded),
      ['get', `?topicId=${encoded}`],
      ['get', `?status=${encoded}`],
    ]
    for (const [method, path, body] of routes) {
      const res = await callExercises(method, token, path, body)
      expect(res.status).toBe(400)
      expect(res.body.error).toBe('Datos inválidos')
      expect(res.text).not.toContain(carga)
    }
  })

  it.each(ATTACK_PAYLOADS)('SE-03: "%s" en los textos se guarda y vuelve literal', async (carga) => {
    const { token } = practiceHelper.createTeacher()
    const texts = { statement: carga, explanation: carga, options: [carga, 'b', 'c', 'd'] }
    const { id } = await createDraft(token, texts)
    const res = await callExercises('get', token, `/${id}`)
    expect(res.headers['content-type']).toMatch(/application\/json/)
    expect(res.body.exercise).toMatchObject(texts)
  })
})
