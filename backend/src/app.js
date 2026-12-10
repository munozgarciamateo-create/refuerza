const express = require('express')
const helmet = require('helmet')
const cors = require('cors')
const config = require('./config')
const { notFound, errorHandler } = require('./middleware/error')
const healthRoutes = require('./routes/health.routes')

const app = express()

app.use(helmet())
// Autenticación por Bearer (sin cookies): no hace falta `credentials`.
app.use(cors({ origin: config.frontendUrl }))
app.use(express.json())

app.use('/api/health', healthRoutes)
// Sprint 1: aquí se montan /api/auth, /api/topics, /api/practice-sessions y /api/courses.

app.use(notFound)
app.use(errorHandler)

// Solo arranca el servidor si se ejecuta directamente (no al ser importado por tests)
if (require.main === module) {
  app.listen(config.port, () => {
    console.log(`API lista en http://localhost:${config.port}`)
  })
}

module.exports = app
