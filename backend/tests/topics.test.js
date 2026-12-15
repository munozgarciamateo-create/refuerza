// HU-02a: GET /api/topics (docs/api.md §Temas).
const request = require('supertest')
const app = require('../src/app')
const { ROLES, MIN_PUBLISHED_TO_PRACTICE, EXERCISE_STATUS } = require('../src/utils/constants')
const { tokenFor, createTopic, addExercises, levelsOf, seedTopicId } = require('./helpers/practice')

function getTopics(token = tokenFor('ana.q')) {
  return request(app).get('/api/topics').set('Authorization', `Bearer ${token}`)
}

async function findTopic(topicId) {
  const res = await getTopics()
  expect(res.status).toBe(200)
  return res.body.topics.find((topic) => topic.id === topicId)
}

describe('GET /api/topics', () => {
  it('un estudiante recibe los temas de la semilla solo con los campos del contrato', async () => {
    expect(await findTopic(seedTopicId())).toEqual({
      id: seedTopicId(),
      subject: 'math',
      name: 'Fracciones',
      publishedCount: 15,
    })
  })

  it('un docente también puede ver los temas', async () => {
    const res = await getTopics(tokenFor('rosa.vargas@refuerza.test', ROLES.TEACHER))
    expect(res.status).toBe(200)
    expect(res.body.topics.length).toBeGreaterThan(0)
  })

  it('incluye un tema justo en MIN_PUBLISHED_TO_PRACTICE', async () => {
    const topicId = createTopic(levelsOf(MIN_PUBLISHED_TO_PRACTICE))
    expect(await findTopic(topicId)).toMatchObject({ publishedCount: MIN_PUBLISHED_TO_PRACTICE })
  })

  it('no incluye un tema con uno menos que el mínimo', async () => {
    const topicId = createTopic(levelsOf(MIN_PUBLISHED_TO_PRACTICE - 1))
    expect(await findTopic(topicId)).toBeUndefined()
  })

  it.each([EXERCISE_STATUS.DRAFT, EXERCISE_STATUS.ARCHIVED])(
    'los ejercicios "%s" no cuentan para el mínimo (RN-03)',
    async (status) => {
      const topicId = createTopic(levelsOf(MIN_PUBLISHED_TO_PRACTICE - 1))
      addExercises(topicId, levelsOf(MIN_PUBLISHED_TO_PRACTICE), status)
      expect(await findTopic(topicId)).toBeUndefined()
    },
  )

  it('sin token → 401', async () => {
    const res = await request(app).get('/api/topics')
    expect(res.status).toBe(401)
    expect(res.body).toEqual({ error: 'Token no proporcionado' })
  })
})
