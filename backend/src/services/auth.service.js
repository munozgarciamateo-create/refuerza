const crypto = require('node:crypto')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const config = require('../config')
const userModel = require('../models/user.model')
const { BCRYPT_ROUNDS, JWT_ALGORITHM } = require('../utils/constants')
const { UnauthorizedError } = require('../utils/errors')
const { normalizeLogin, validateLoginInput, assertValid } = require('../utils/validators')

const INVALID_CREDENTIALS_MESSAGE = 'Credenciales inválidas'
const INVALID_TOKEN_MESSAGE = 'Token inválido o expirado'
const DUMMY_PASSWORD_BYTES = 32

// R-07: si el usuario no existe se compara igual contra este hash, para que la respuesta tarde
// lo mismo y no revele qué cuentas existen. Se genera al arrancar con un valor aleatorio.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  crypto.randomBytes(DUMMY_PASSWORD_BYTES).toString('hex'),
  BCRYPT_ROUNDS,
)

function signToken({ id, role }) {
  return jwt.sign({ sub: id, role }, config.jwtSecret, {
    algorithm: JWT_ALGORITHM,
    expiresIn: config.jwtExpiresIn,
  })
}

async function verifyCredentials(login, password) {
  const credentials = userModel.findCredentialsByLogin(normalizeLogin(login))
  const hash = credentials ? credentials.passwordHash : DUMMY_PASSWORD_HASH
  const esContrasenaCorrecta = await bcrypt.compare(password, hash)
  const sonCredencialesValidas = credentials !== null && esContrasenaCorrecta
  if (!sonCredencialesValidas) {
    throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE)
  }
  return credentials
}

// HU-01: mismo mensaje y tiempo parecido si el usuario no existe o la contraseña falla.
async function login(input = {}) {
  assertValid(validateLoginInput(input))
  const credentials = await verifyCredentials(input.login, input.password)
  return {
    token: signToken(credentials),
    user: userModel.findPublicUserById(credentials.id),
  }
}

function getCurrentUser(userId) {
  const user = userModel.findPublicUserById(userId)
  if (!user) {
    throw new UnauthorizedError(INVALID_TOKEN_MESSAGE)
  }
  return user
}

module.exports = { login, getCurrentUser }
