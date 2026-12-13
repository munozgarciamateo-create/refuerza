const express = require('express')
const request = require('supertest')
const { notFound, errorHandler } = require('../src/middleware/error')
const {
  ValidationError,
  NotFoundError,
  ForbiddenError,
  ConflictError,
} = require('../src/utils/errors')

const SQLITE_MESSAGE = 'SQLITE_ERROR: no such table: users'
const GENERIC_500 = { error: 'Error interno del servidor' }

function buildApp() {
  const app = express()
  app.use(express.json())
  const details = [{ field: 'chosenOption', message: 'Debe estar entre 0 y 3' }]
  app.get('/validation', () => {
    throw new ValidationError('Datos inválidos', details)
  })
  app.get('/not-found', () => {
    throw new NotFoundError('Tema no encontrado')
  })
  app.get('/forbidden', () => {
    throw new ForbiddenError()
  })
  app.get('/conflict', () => {
    throw new ConflictError('Ya tienes una práctica en curso de este tema', { sessionId: 9 })
  })
  app.get('/boom', () => {
    throw new Error(SQLITE_MESSAGE)
  })
  app.post('/boom', () => {
    throw new Error(SQLITE_MESSAGE)
  })
  app.post('/echo', (req, res) => res.json(req.body))
  app.use(notFound)
  app.use(errorHandler)
  return app
}

describe('middleware de errores', () => {
  const app = buildApp()

  it('ValidationError → 400 con details', async () => {
    const res = await request(app).get('/validation')
    expect(res.status).toBe(400)
    expect(res.body).toEqual({
      error: 'Datos inválidos',
      details: [{ field: 'chosenOption', message: 'Debe estar entre 0 y 3' }],
    })
  })

  it('NotFoundError → 404 con su mensaje', async () => {
    const res = await request(app).get('/not-found')
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Tema no encontrado' })
  })

  it('ForbiddenError → 403', async () => {
    const res = await request(app).get('/forbidden')
    expect(res.status).toBe(403)
    expect(res.body).toEqual({ error: 'No tienes permiso para esta acción' })
  })

  it('ConflictError → 409 con campos extra (sessionId)', async () => {
    const res = await request(app).get('/conflict')
    expect(res.status).toBe(409)
    expect(res.body).toEqual({
      error: 'Ya tienes una práctica en curso de este tema',
      sessionId: 9,
    })
  })

  it('error desconocido → 500 genérico, sin stack ni mensaje de SQLite', async () => {
    const res = await request(app).get('/boom')
    expect(res.status).toBe(500)
    expect(res.body).toEqual(GENERIC_500)
    expect(res.text).not.toContain('SQLITE')
    expect(res.text).not.toContain('at ')
  })

  it('JSON mal formado → 400 "JSON inválido"', async () => {
    const res = await request(app)
      .post('/echo')
      .set('Content-Type', 'application/json')
      .send('{"login": "ana.q",')
    expect(res.status).toBe(400)
    expect(res.body).toEqual({ error: 'JSON inválido' })
  })

  it('ruta inexistente → 404 sin reflejar la URL', async () => {
    const res = await request(app).get('/no-existe?token=abc')
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Ruta no encontrada' })
  })

  describe('log de errores inesperados', () => {
    const originalEnv = process.env.NODE_ENV

    afterEach(() => {
      process.env.NODE_ENV = originalEnv
      vi.restoreAllMocks()
    })

    it('registra el error pero nunca el body, el token ni la query', async () => {
      process.env.NODE_ENV = 'development'
      const password = process.env.SEED_STUDENT_PASSWORD
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {})

      await request(app)
        .post('/boom?respuesta=2')
        .set('Authorization', 'Bearer token-secreto')
        .send({ login: 'ana.q', password })

      expect(spy).toHaveBeenCalled()
      const logged = spy.mock.calls.flat().join(' ')
      expect(logged).toContain('POST /boom')
      expect(logged).not.toContain(password)
      expect(logged).not.toContain('ana.q')
      expect(logged).not.toContain('token-secreto')
      expect(logged).not.toContain('respuesta=2')
    })

    it('en NODE_ENV=test no escribe en consola', async () => {
      process.env.NODE_ENV = 'test'
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
      await request(app).get('/boom')
      expect(spy).not.toHaveBeenCalled()
    })
  })
})
