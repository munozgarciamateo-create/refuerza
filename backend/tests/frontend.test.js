const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const express = require('express')
const request = require('supertest')
const app = require('../src/app')
const { resolveFrontendDist } = require('../src/config')
const { mountFrontend } = require('../src/routes/frontend.routes')
const { notFound, errorHandler } = require('../src/middleware/error')

const INDEX_HTML = '<!doctype html><html><body><div id="app"></div></body></html>'
const ASSET_JS = 'console.log("asset")'

function createFakeDist() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'refuerza-dist-'))
  fs.mkdirSync(path.join(dir, 'assets'))
  fs.writeFileSync(path.join(dir, 'index.html'), INDEX_HTML)
  fs.writeFileSync(path.join(dir, 'assets', 'app.js'), ASSET_JS)
  return dir
}

// App mínima con el mismo orden que app.js: /api → frontend → 404 → errores.
function buildAppWithFrontend(dir) {
  const testApp = express()
  testApp.get('/api/health', (req, res) => res.json({ status: 'ok' }))
  mountFrontend(testApp, dir)
  testApp.use(notFound)
  testApp.use(errorHandler)
  return testApp
}

describe('config: resolveFrontendDist (FRONTEND_DIST)', () => {
  it.each([undefined, '', '   '])('%j → null (desarrollo y tests)', (value) => {
    expect(resolveFrontendDist(value)).toBeNull()
  })

  it('ruta relativa → absoluta respecto a backend/', () => {
    const esperado = path.resolve(__dirname, '..', '../frontend-dist')
    expect(resolveFrontendDist('../frontend-dist')).toBe(esperado)
  })
})

describe('mountFrontend: Express sirve el frontend construido', () => {
  let distDir
  let testApp

  beforeAll(() => {
    distDir = createFakeDist()
    testApp = buildAppWithFrontend(distDir)
  })

  afterAll(() => {
    fs.rmSync(distDir, { recursive: true, force: true })
  })

  it('GET / devuelve index.html', async () => {
    const res = await request(testApp).get('/')
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toMatch(/text\/html/)
    expect(res.text).toBe(INDEX_HTML)
  })

  it('sirve archivos estáticos de assets/', async () => {
    const res = await request(testApp).get('/assets/app.js')
    expect(res.status).toBe(200)
    expect(res.text).toBe(ASSET_JS)
  })

  it('una ruta de la SPA (vue-router) devuelve index.html', async () => {
    const res = await request(testApp).get('/practica/9')
    expect(res.status).toBe(200)
    expect(res.text).toBe(INDEX_HTML)
  })

  it('/api inexistente sigue devolviendo el 404 JSON del contrato', async () => {
    const res = await request(testApp).get('/api/no-existe')
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Ruta no encontrada' })
  })

  it('/api/health no se ve afectado', async () => {
    const res = await request(testApp).get('/api/health')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ status: 'ok' })
  })

  it('un método distinto de GET fuera de /api da 404 JSON', async () => {
    const res = await request(testApp).post('/practica/9')
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Ruta no encontrada' })
  })
})

describe('mountFrontend: sin frontend construido', () => {
  it('directorio null → no monta nada', async () => {
    const res = await request(buildAppWithFrontend(null)).get('/')
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Ruta no encontrada' })
  })

  it('directorio sin index.html → no monta nada', async () => {
    const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'refuerza-empty-'))
    const res = await request(buildAppWithFrontend(emptyDir)).get('/')
    fs.rmSync(emptyDir, { recursive: true, force: true })
    expect(res.status).toBe(404)
  })

  it('la app real sin FRONTEND_DIST responde 404 JSON en / (como hasta ahora)', async () => {
    const res = await request(app).get('/')
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Ruta no encontrada' })
  })
})
