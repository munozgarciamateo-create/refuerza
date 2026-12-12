const crypto = require('node:crypto')

// Contraseñas de la semilla generadas en cada ejecución: nunca literales en el código.
const SEED_PASSWORD_BYTES = 16

process.env.DB_FILE = ':memory:'
process.env.JWT_SECRET = 'secreto-de-test'
process.env.JWT_EXPIRES_IN = '1h'
process.env.SEED_DEMO_DATA = 'true'
process.env.SEED_TEACHER_PASSWORD = crypto.randomBytes(SEED_PASSWORD_BYTES).toString('hex')
process.env.SEED_STUDENT_PASSWORD = crypto.randomBytes(SEED_PASSWORD_BYTES).toString('hex')
