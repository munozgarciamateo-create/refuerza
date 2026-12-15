import api from './api.js'
import { HTTP_STATUS } from '../utils/constants.js'
import { estaTerminada } from '../utils/practice.js'

const SESSIONS_PATH = '/practice-sessions'

export function isConflict(error) {
  return error.response?.status === HTTP_STATUS.CONFLICT
}

export async function fetchTopics() {
  const { data } = await api.get('/topics')
  return data.topics
}

// Devuelve el id de la sesión nueva o, si ya había una en curso del tema, el de esa (RN-04).
export async function startOrResumeSession(topicId) {
  try {
    const { data } = await api.post(SESSIONS_PATH, { topicId })
    return data.session.id
  } catch (error) {
    const sessionId = isConflict(error) ? error.response.data?.sessionId : null
    if (sessionId) return sessionId
    throw error
  }
}

async function fetchSession(sessionId) {
  const { data } = await api.get(`${SESSIONS_PATH}/${sessionId}`)
  return data.session
}

// Un 409 significa que la práctica terminó: se vuelve a leer la sesión para el resumen.
export async function fetchNextStep(session) {
  try {
    const { data } = await api.get(`${SESSIONS_PATH}/${session.id}/next`)
    return { session, question: data.question }
  } catch (error) {
    if (!isConflict(error)) throw error
    const updated = await fetchSession(session.id)
    if (estaTerminada(updated)) return { session: updated, question: null }
    throw error
  }
}

// Punto de partida al abrir o recargar: la pregunta pendiente o, si terminó, el resumen.
export async function fetchPractice(sessionId) {
  const session = await fetchSession(sessionId)
  return estaTerminada(session) ? { session, question: null } : fetchNextStep(session)
}

export async function sendAnswer(sessionId, { exerciseId, chosenOption }) {
  const { data } = await api.post(`${SESSIONS_PATH}/${sessionId}/answers`, {
    exerciseId,
    chosenOption,
  })
  return data
}
