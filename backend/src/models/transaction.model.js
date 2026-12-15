const { db } = require('../db')

const UNIQUE_VIOLATION_CODE = 'SQLITE_CONSTRAINT_UNIQUE'

// IMMEDIATE toma el turno de escritura desde el inicio: lo que se lee dentro no cambia antes de escribir.
function runInTransaction(work) {
  return db.transaction(work).immediate()
}

function isUniqueViolation(err) {
  return err?.code === UNIQUE_VIOLATION_CODE
}

module.exports = { runInTransaction, isUniqueViolation }
