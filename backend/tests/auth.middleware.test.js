const express = require('express')
const request = require('supertest')
const jwt = require('jsonwebtoken')
const { authenticate, authorize } = require('../src/middleware/auth')
const { errorHandler } = require('../src/middleware/error')

const SECRET = process.env.JWT_SECRET

function buildApp() {
  const app = express()
  app.get('/privada', authenticate, authorize('teacher'), (req, res) => {
    res.json({ user: req.user })
  })
  app.use(errorHandler)
  return app
}

function sign(payload, options = {}) {
  return jwt.sign(payload, SECRET, { expiresIn: '1h', ...options })
}

function base64url(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url')
}

describe('middleware de autenticación y roles', () => {
  const app = buildApp()
  const INVALID_TOKEN = { error: 'Token inválido o expirado' }

  it('sin cabecera Authorization → 401', async () => {
    const res = await request(app).get('/privada')
    expect(res.status).toBe(401)
    expect(res.body).toEqual({ error: 'Token no proporcionado' })
  })

  it('cabecera sin esquema Bearer → 401', async () => {
    const res = await request(app).get('/privada').set('Authorization', 'Basic abc123')
    expect(res.status).toBe(401)
    expect(res.body).toEqual({ error: 'Token no proporcionado' })
  })

  it('token manipulado (payload cambiado, firma original) → 401', async () => {
    const [header, , signature] = sign({ sub: 3, role: 'student' }).split('.')
    const forged = base64url({ sub: 3, role: 'teacher' })
    const res = await request(app)
      .get('/privada')
      .set('Authorization', `Bearer ${header}.${forged}.${signature}`)
    expect(res.status).toBe(401)
    expect(res.body).toEqual(INVALID_TOKEN)
  })

  it('token firmado con otro secreto → 401', async () => {
    const token = jwt.sign({ sub: 1, role: 'teacher' }, 'otro-secreto')
    const res = await request(app).get('/privada').set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(401)
    expect(res.body).toEqual(INVALID_TOKEN)
  })

  it('token con alg "none" → 401', async () => {
    const token = `${base64url({ alg: 'none', typ: 'JWT' })}.${base64url({ sub: 1, role: 'teacher' })}.`
    const res = await request(app).get('/privada').set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(401)
    expect(res.body).toEqual(INVALID_TOKEN)
  })

  it('token expirado → 401', async () => {
    const expiredAt = Math.floor(Date.now() / 1000) - 60
    const token = jwt.sign({ sub: 1, role: 'teacher', exp: expiredAt }, SECRET)
    const res = await request(app).get('/privada').set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(401)
    expect(res.body).toEqual(INVALID_TOKEN)
  })

  it.each([
    [{ sub: 1, role: 'admin' }],
    [{ sub: 'abc', role: 'teacher' }],
    [{ role: 'teacher' }],
  ])('payload inválido %j → 401', async (payload) => {
    const res = await request(app).get('/privada').set('Authorization', `Bearer ${sign(payload)}`)
    expect(res.status).toBe(401)
    expect(res.body).toEqual(INVALID_TOKEN)
  })

  it('rol incorrecto (student en ruta de teacher) → 403', async () => {
    const token = sign({ sub: 3, role: 'student' })
    const res = await request(app).get('/privada').set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(403)
    expect(res.body).toEqual({ error: 'No tienes permiso para esta acción' })
  })

  it('rol correcto → 200 y req.user es solo { id, role }', async () => {
    const token = sign({ sub: 1, role: 'teacher', displayName: 'no-debe-pasar' })
    const res = await request(app).get('/privada').set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.user).toEqual({ id: 1, role: 'teacher' })
  })

  it('authorize sin req.user → 401', async () => {
    const appSinAuth = express()
    appSinAuth.get('/x', authorize('teacher'), (req, res) => res.json({}))
    appSinAuth.use(errorHandler)
    const res = await request(appSinAuth).get('/x')
    expect(res.status).toBe(401)
  })
})
