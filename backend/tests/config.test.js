const crypto = require('node:crypto')
const {
  parseBoolean,
  resolveSeedPasswords,
  resolveTrustProxyHops,
  resolveObservationsKey,
} = require('../src/config')
const { ENCRYPTION_KEY_BYTES } = require('../src/utils/constants')

const PASSWORD_BYTES = 8

function randomPassword() {
  return crypto.randomBytes(PASSWORD_BYTES).toString('hex')
}

describe('config: parseBoolean (SEED_DEMO_DATA)', () => {
  it.each(['true', ' TRUE ', 'True'])('"%s" → true', (value) => {
    expect(parseBoolean(value)).toBe(true)
  })

  it.each([undefined, '', 'false', '1', 'yes'])('%j → false', (value) => {
    expect(parseBoolean(value)).toBe(false)
  })
})

describe('config: resolveSeedPasswords (SEED_TEACHER_PASSWORD / SEED_STUDENT_PASSWORD)', () => {
  it('sin semilla no exige contraseñas y devuelve null', () => {
    expect(resolveSeedPasswords({}, false)).toBeNull()
  })

  it('con semilla devuelve las contraseñas del entorno', () => {
    const teacher = randomPassword()
    const student = randomPassword()
    const env = { SEED_TEACHER_PASSWORD: teacher, SEED_STUDENT_PASSWORD: student }

    expect(resolveSeedPasswords(env, true)).toEqual({ teacher, student })
  })

  it.each([
    ['SEED_TEACHER_PASSWORD', { SEED_STUDENT_PASSWORD: randomPassword() }],
    ['SEED_STUDENT_PASSWORD', { SEED_TEACHER_PASSWORD: randomPassword() }],
    ['SEED_TEACHER_PASSWORD', { SEED_TEACHER_PASSWORD: '  ', SEED_STUDENT_PASSWORD: randomPassword() }],
  ])('con semilla y sin %s lanza error (el servidor no arranca)', (missing, env) => {
    expect(() => resolveSeedPasswords(env, true)).toThrowError(missing)
  })
})

describe('config: resolveTrustProxyHops (TRUST_PROXY_HOPS)', () => {
  it.each([{}, { TRUST_PROXY_HOPS: '' }, { TRUST_PROXY_HOPS: '   ' }])(
    'sin valor (%j) → 0: sin proxy, se usa la IP de la conexión',
    (env) => {
      expect(resolveTrustProxyHops(env)).toBe(0)
    },
  )

  it.each([
    ['0', 0],
    ['1', 1],
    [' 2 ', 2],
  ])('"%s" → %i', (value, expected) => {
    expect(resolveTrustProxyHops({ TRUST_PROXY_HOPS: value })).toBe(expected)
  })

  it.each(['-1', 'abc', '1.5', 'true', '1h'])('"%s" no es un entero ≥ 0: el servidor no arranca', (value) => {
    expect(() => resolveTrustProxyHops({ TRUST_PROXY_HOPS: value })).toThrowError('TRUST_PROXY_HOPS')
  })
})

describe('config: resolveObservationsKey (OBSERVATIONS_ENCRYPTION_KEY, R-13)', () => {
  const base64Key = (bytes) => crypto.randomBytes(bytes).toString('base64')
  const resolve = (value) => resolveObservationsKey({ OBSERVATIONS_ENCRYPTION_KEY: value })

  it('32 bytes en base64 (lo que genera Render) → los mismos bytes', () => {
    const value = base64Key(ENCRYPTION_KEY_BYTES)
    const key = resolve(` ${value} `)
    expect(key).toHaveLength(ENCRYPTION_KEY_BYTES)
    expect(key.toString('base64')).toBe(value)
  })

  it.each([undefined, '', '   '])('R-13: sin clave (%j) el servidor no arranca', (value) => {
    expect(() => resolve(value)).toThrowError('OBSERVATIONS_ENCRYPTION_KEY')
  })

  it.each([
    ['corta', base64Key(ENCRYPTION_KEY_BYTES - 1)],
    ['larga', base64Key(ENCRYPTION_KEY_BYTES + 1)],
    ['en hexadecimal', crypto.randomBytes(ENCRYPTION_KEY_BYTES).toString('hex')],
    ['con caracteres que no son base64', `${base64Key(ENCRYPTION_KEY_BYTES)}!`],
  ])('R-13: con una clave %s no arranca y el error no la muestra', (_caso, value) => {
    expect(() => resolve(value)).toThrowError('OBSERVATIONS_ENCRYPTION_KEY')
    expect(() => resolve(value)).not.toThrowError(value)
  })
})
