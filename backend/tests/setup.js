const crypto = require('node:crypto')

// Contraseñas de la semilla generadas en cada ejecución: nunca literales en el código.
// La clave JWT también es aleatoria y cumple MIN_JWT_SECRET_LENGTH (32 bytes → 64 caracteres hex).
const SEED_PASSWORD_BYTES = 16
const JWT_SECRET_BYTES = 32
// Clave de las observaciones (HU-08): 32 bytes en base64, también distinta en cada ejecución.
const OBSERVATIONS_KEY_BYTES = 32

process.env.DB_FILE = ':memory:'
process.env.JWT_SECRET = crypto.randomBytes(JWT_SECRET_BYTES).toString('hex')
process.env.JWT_EXPIRES_IN = '1h'
process.env.OBSERVATIONS_ENCRYPTION_KEY = crypto
  .randomBytes(OBSERVATIONS_KEY_BYTES)
  .toString('base64')
process.env.SEED_DEMO_DATA = 'true'
// Como Render: un proxy delante. Las pruebas usan X-Forwarded-For para separar los contadores de R-07.
process.env.TRUST_PROXY_HOPS = '1'
process.env.SEED_TEACHER_PASSWORD = crypto.randomBytes(SEED_PASSWORD_BYTES).toString('hex')
process.env.SEED_STUDENT_PASSWORD = crypto.randomBytes(SEED_PASSWORD_BYTES).toString('hex')
