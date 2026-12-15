// HU-08 / R-13: cifrado AES-256-GCM. Textos ficticios.
const crypto = require('node:crypto')
const { encryptText, decryptText } = require('../src/utils/encryption')
const {
  ENCRYPTION_KEY_BYTES,
  ENCRYPTION_IV_BYTES,
  ENCRYPTION_TAG_BYTES,
} = require('../src/utils/constants')

const KEY = crypto.randomBytes(ENCRYPTION_KEY_BYTES)
const CONTEXT = 'contexto:1'
const TEXT = 'Observación ficticia: mejoró en fracciones 👍\nSegunda línea'

const encrypt = (text = TEXT) => encryptText(text, { key: KEY, context: CONTEXT })

function flipFirstBit(buffer) {
  const altered = Buffer.from(buffer)
  altered[0] ^= 1
  return altered
}

describe('encryptText / decryptText (R-13)', () => {
  it('descifra el mismo texto, con tildes, emojis y saltos de línea', () => {
    expect(decryptText(encrypt(), { key: KEY, context: CONTEXT })).toBe(TEXT)
  })

  it('el resultado no contiene el texto y sus partes tienen el largo esperado', () => {
    const { ciphertext, iv, authTag } = encrypt()
    expect(ciphertext.includes(Buffer.from('ficticia'))).toBe(false)
    expect(iv).toHaveLength(ENCRYPTION_IV_BYTES)
    expect(authTag).toHaveLength(ENCRYPTION_TAG_BYTES)
  })

  it('el mismo texto cifrado dos veces usa otro IV y da otro resultado', () => {
    const first = encrypt()
    const second = encrypt()
    expect(first.iv.equals(second.iv)).toBe(false)
    expect(first.ciphertext.equals(second.ciphertext)).toBe(false)
  })

  it.each(['ciphertext', 'iv', 'authTag'])('si se altera %s, falla en vez de devolver texto', (part) => {
    const encrypted = encrypt()
    const altered = { ...encrypted, [part]: flipFirstBit(encrypted[part]) }
    expect(() => decryptText(altered, { key: KEY, context: CONTEXT })).toThrow()
  })

  it('una etiqueta recortada se rechaza', () => {
    const encrypted = encrypt()
    const altered = { ...encrypted, authTag: encrypted.authTag.subarray(0, 4) }
    expect(() => decryptText(altered, { key: KEY, context: CONTEXT })).toThrow()
  })

  it('con otra clave falla', () => {
    const otherKey = crypto.randomBytes(ENCRYPTION_KEY_BYTES)
    expect(() => decryptText(encrypt(), { key: otherKey, context: CONTEXT })).toThrow()
  })

  it('con otro contexto falla: un registro no se puede mover a otro estudiante', () => {
    expect(() => decryptText(encrypt(), { key: KEY, context: 'contexto:2' })).toThrow()
  })
})
