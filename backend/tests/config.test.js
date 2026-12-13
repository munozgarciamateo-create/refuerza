const crypto = require('node:crypto')
const { parseBoolean, resolveSeedPasswords } = require('../src/config')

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
