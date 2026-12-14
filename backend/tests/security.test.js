// Pruebas de los riesgos de docs/security-plan.md (R-01, R-02, R-03). Solo valores ficticios.
const {
  resolveJwtSecret,
  resolveSeedPasswords,
  resolveJwtExpiresIn,
} = require('../src/config')
const {
  MIN_JWT_SECRET_LENGTH,
  MIN_PASSWORD_LENGTH,
  MAX_JWT_EXPIRES_IN_SECONDS,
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
