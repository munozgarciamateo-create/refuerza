// Pruebas de los riesgos de docs/security-plan.md (R-01, R-02, R-03, R-05, R-06) y SE-04.
// Solo valores ficticios.
const express = require('express')
const request = require('supertest')
const app = require('../src/app')
const { errorHandler } = require('../src/middleware/error')
const { ConflictError } = require('../src/utils/errors')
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
