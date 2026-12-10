const Database = require('better-sqlite3')
const fs = require('node:fs')
const path = require('node:path')
const config = require('../config')

const MEMORY_DB = ':memory:'

function createDatabase(dbFile = config.dbFile) {
  const esMemoria = dbFile === MEMORY_DB
  if (!esMemoria) {
    fs.mkdirSync(path.dirname(dbFile), { recursive: true })
  }

  const db = new Database(dbFile)
  db.pragma('foreign_keys = ON')
  if (!esMemoria) {
    db.pragma('journal_mode = WAL')
  }
  return db
}

module.exports = { createDatabase, MEMORY_DB }
