// Apoyo para las pruebas de ejercicios del docente (HU-05). Solo datos ficticios.
const request = require('supertest')
const app = require('../../src/app')
const { db } = require('../../src/db')
const { MIN_LEVEL, OPTIONS_PER_EXERCISE } = require('../../src/utils/constants')

function buildExercise(overrides = {}) {
  return {
    topicId: 1,
    level: MIN_LEVEL,
    statement: 'Enunciado ficticio de prueba',
    options: Array.from({ length: OPTIONS_PER_EXERCISE }, (_, i) => `Opción ficticia ${i}`),
    correctOption: 2,
    explanation: 'Explicación ficticia de prueba',
    ...overrides,
  }
}

// Petición a /api/exercises; sin token no manda la cabecera.
function callExercises(method, token, path = '', body) {
  const call = request(app)[method](`/api/exercises${path}`)
  if (token) call.set('Authorization', `Bearer ${token}`)
  return body === undefined ? call : call.send(body)
}

async function createDraft(token, overrides) {
  const res = await callExercises('post', token, '', buildExercise(overrides))
  return res.body.exercise
}

async function createPublished(token, overrides) {
  const { id } = await createDraft(token, overrides)
  const res = await callExercises('patch', token, `/${id}/publish`)
  return res.body.exercise
}

function exerciseRow(id) {
  return db.prepare('SELECT * FROM exercises WHERE id = ?').get(id)
}

function countExercises() {
  return db.prepare('SELECT COUNT(*) AS count FROM exercises').get().count
}

// Deja un borrador inválido en la base, sin pasar por la API.
function breakStatement(id) {
  db.prepare('UPDATE exercises SET statement = ? WHERE id = ?').run('corto', id)
}

module.exports = {
  buildExercise,
  callExercises,
  createDraft,
  createPublished,
  exerciseRow,
  countExercises,
  breakStatement,
}
