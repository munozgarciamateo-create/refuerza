const { db } = require('../db')

// Consulta real a SQLite: lanza si la base no responde.
function pingDatabase() {
  return db.prepare('SELECT 1 AS ok').get()
}

module.exports = { pingDatabase }
