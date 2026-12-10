const request = require('supertest')
const app = require('../src/app')
const { db } = require('../src/db')
const config = require('../src/config')

const FRONTEND_URL = config.frontendUrl

describe('GET /api/health', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('200 con la BD disponible', async () => {
    const res = await request(app).get('/api/health')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ status: 'ok', db: 'ok', timestamp: expect.any(String) })
    expect(new Date(res.body.timestamp).toISOString()).toBe(res.body.timestamp)
  })

  it('hace una consulta real a SQLite', async () => {
    const spy = vi.spyOn(db, 'prepare')
    await request(app).get('/api/health')
    expect(spy).toHaveBeenCalledWith('SELECT 1 AS ok')
  })

  it('503 si la BD falla, sin filtrar el mensaje de SQLite', async () => {
    vi.spyOn(db, 'prepare').mockImplementation(() => {
      throw new Error('SQLITE_CANTOPEN: unable to open database file')
    })
    const res = await request(app).get('/api/health')
    expect(res.status).toBe(503)
    expect(res.body).toEqual({ status: 'error', db: 'unreachable' })
    expect(res.text).not.toContain('SQLITE')
  })
})

describe('cabeceras de seguridad y CORS', () => {
  it('helmet: nosniff y sin x-powered-by', async () => {
    const res = await request(app).get('/api/health')
    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(res.headers['x-powered-by']).toBeUndefined()
  })

  it('CORS permite FRONTEND_URL', async () => {
    const res = await request(app).get('/api/health').set('Origin', FRONTEND_URL)
    expect(res.headers['access-control-allow-origin']).toBe(FRONTEND_URL)
  })

  it('CORS no autoriza otros orígenes', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'https://malicioso.example')
    expect(res.headers['access-control-allow-origin']).not.toBe('https://malicioso.example')
  })

  it('ruta inexistente de la API → 404 en formato único', async () => {
    const res = await request(app).get('/api/nada')
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Ruta no encontrada' })
  })
})
