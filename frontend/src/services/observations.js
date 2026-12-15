import api from './api.js'

const observationsPath = (courseId, studentId) =>
  `/courses/${courseId}/students/${studentId}/observations`

export async function fetchObservations(courseId, studentId) {
  const { data } = await api.get(observationsPath(courseId, studentId))
  return data.observations
}

export async function createObservation(courseId, studentId, text) {
  const { data } = await api.post(observationsPath(courseId, studentId), { text })
  return data.observation
}
