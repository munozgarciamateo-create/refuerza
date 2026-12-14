const crypto = require('node:crypto')

// Contraseñas de la semilla generadas en cada ejecución: nunca literales en el código.
// La clave JWT también es aleatoria y cumple MIN_JWT_SECRET_LENGTH (32 bytes → 64 caracteres hex).
const SEED_PASSWORD_BYTES = 16
const JWT_SECRET_BYTES = 32

process.env.DB_FILE = ':memory:'
process.env.JWT_SECRET = crypto.randomBytes(JWT_SECRET_BYTES).toString('hex')
process.env.JWT_EXPIRES_IN = '1h'
process.env.SEED_DEMO_DATA = 'true'
process.env.SEED_TEACHER_PASSWORD = crypto.randomBytes(SEED_PASSWORD_BYTES).toString('hex')
process.env.SEED_STUDENT_PASSWORD = crypto.randomBytes(SEED_PASSWORD_BYTES).toString('hex')
