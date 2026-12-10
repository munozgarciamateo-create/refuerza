const express = require('express')
const config = require('./config')

const app = express()

app.use(express.json())

// Solo arranca el servidor si se ejecuta directamente (no al ser importado por tests)
if (require.main === module) {
  app.listen(config.port, () => {
    console.log(`API lista en http://localhost:${config.port}`)
  })
}

module.exports = app
