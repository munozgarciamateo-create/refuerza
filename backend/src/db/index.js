const config = require('../config')
const { createDatabase } = require('./database')
const { runMigrations } = require('./migrations')
const { seedDatabase } = require('./seed')

const db = createDatabase(config.dbFile)
runMigrations(db)

// Solo datos ficticios: se activa con SEED_DEMO_DATA=true (desarrollo y despliegue de demostración).
if (config.seedDemoData) {
  seedDatabase(db, config.seedPasswords)
}

module.exports = { db }
