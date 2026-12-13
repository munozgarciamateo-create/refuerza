const fs = require('node:fs')
const path = require('node:path')
const express = require('express')

const INDEX_FILE = 'index.html'
const API_PREFIX = '/api'

function tieneFrontendConstruido(dir) {
  const tieneDirectorio = typeof dir === 'string' && dir !== ''
  return tieneDirectorio && fs.existsSync(path.join(dir, INDEX_FILE))
}

// Fallback de la SPA (vue-router en modo history): todo GET fuera de /api recibe index.html.
// Las rutas /api pasan de largo y terminan en el 404 JSON del contrato.
function spaFallback(indexPath) {
  return (req, res, next) => {
    const esRutaDeApi = req.path === API_PREFIX || req.path.startsWith(`${API_PREFIX}/`)
    if (esRutaDeApi) return next()
    return res.sendFile(indexPath)
  }
}

// Solo en producción (FRONTEND_DIST): Express sirve el build de Vite en el mismo dominio que la API.
function mountFrontend(app, dir) {
  if (!tieneFrontendConstruido(dir)) return
  app.use(express.static(dir, { index: INDEX_FILE }))
  app.get('*', spaFallback(path.join(dir, INDEX_FILE)))
}

module.exports = { mountFrontend }
