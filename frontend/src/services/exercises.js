import api from './api.js'

const EXERCISES_PATH = '/exercises'

// Todos los temas, también los que aún no tienen ejercicios suficientes para practicar.
export async function fetchExerciseTopics() {
  const { data } = await api.get(`${EXERCISES_PATH}/topics`)
  return data.topics
}

export async function fetchExercises() {
  const { data } = await api.get(EXERCISES_PATH)
  return data.exercises
}

export async function fetchExercise(exerciseId) {
  const { data } = await api.get(`${EXERCISES_PATH}/${exerciseId}`)
  return data.exercise
}

// Sin id crea un ejercicio sin publicar; con id guarda los cambios.
export async function saveExercise(exerciseId, exercise) {
  const { data } = exerciseId
    ? await api.patch(`${EXERCISES_PATH}/${exerciseId}`, exercise)
    : await api.post(EXERCISES_PATH, exercise)
  return data.exercise
}

export async function publishExercise(exerciseId) {
  const { data } = await api.patch(`${EXERCISES_PATH}/${exerciseId}/publish`)
  return data.exercise
}

export async function archiveExercise(exerciseId) {
  const { data } = await api.patch(`${EXERCISES_PATH}/${exerciseId}/archive`)
  return data.exercise
}
