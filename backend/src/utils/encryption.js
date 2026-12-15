// R-13: cifrado autenticado AES-256-GCM. Funciones puras: la clave llega como parámetro.
const crypto = require('node:crypto')
const { ENCRYPTION_IV_BYTES, ENCRYPTION_TAG_BYTES } = require('./constants')

const ALGORITHM = 'aes-256-gcm'
const TEXT_ENCODING = 'utf8'
// Largo fijo de la etiqueta: así no se acepta una recortada, más fácil de falsificar.
const CIPHER_OPTIONS = Object.freeze({ authTagLength: ENCRYPTION_TAG_BYTES })

// `context` no es secreto ni se guarda: ata el resultado a su dueño. Con otro contexto no se descifra.
function encryptText(text, { key, context }) {
  // Un IV nuevo por registro: repetirlo con la misma clave rompe la seguridad de GCM.
  const iv = crypto.randomBytes(ENCRYPTION_IV_BYTES)
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, CIPHER_OPTIONS)
  cipher.setAAD(Buffer.from(context, TEXT_ENCODING))
  const ciphertext = Buffer.concat([cipher.update(text, TEXT_ENCODING), cipher.final()])
  return { ciphertext, iv, authTag: cipher.getAuthTag() }
}

// Lanza un error si la clave, el contexto o cualquier byte no coinciden (lo comprueba final()).
function decryptText({ ciphertext, iv, authTag }, { key, context }) {
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, CIPHER_OPTIONS)
  decipher.setAAD(Buffer.from(context, TEXT_ENCODING))
  decipher.setAuthTag(authTag)
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString(TEXT_ENCODING)
}

module.exports = { encryptText, decryptText }
