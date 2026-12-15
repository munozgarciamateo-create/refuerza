const express = require('express')
const helmet = require('helmet')
const cors = require('cors')
const config = require('./config')
const { MAX_JSON_BODY_BYTES } = require('./utils/constants')
const { notFound, errorHandler } = require('./middleware/error')
const healthRoutes = require('./routes/health.routes')
const authRoutes = require('./routes/auth.routes')
const topicRoutes = require('./routes/topic.routes')
const practiceSessionRoutes = require('./routes/practiceSession.routes')
const courseRoutes = require('./routes/course.routes')
const exerciseRoutes = require('./routes/exercise.routes')
const { mountFrontend } = require('./routes/frontend.routes')

const app = express()

// R-07: cuántos proxies hay delante (Render: 1, local: 0). Decide qué IP ve el límite de intentos.
app.set('trust proxy', config.trustProxyHops)

app.use(helmet())
// Autenticación por Bearer (sin cookies): no hace falta `credentials`.
app.use(cors({ origin: config.frontendUrl }))
// R-05: cuerpos chicos (RNF-03); lo que pase el límite responde 413.
app.use(express.json({ limit: MAX_JSON_BODY_BYTES }))

app.use('/api/health', healthRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/topics', topicRoutes)
app.use('/api/practice-sessions', practiceSessionRoutes)
app.use('/api/courses', courseRoutes)
app.use('/api/exercises', exerciseRoutes)

// Producción: el frontend construido se sirve desde el mismo dominio (siempre después de /api).
mountFrontend(app, config.frontendDist)

app.use(notFound)
app.use(errorHandler)

// Solo arranca el servidor si se ejecuta directamente (no al ser importado por tests)
if (require.main === module) {
  app.listen(config.port, () => {
    console.log(`API lista en http://localhost:${config.port}`)
  })
}

module.exports = app
