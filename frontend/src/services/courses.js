import api from './api.js'

const COURSES_PATH = '/courses'

export async function fetchCourses() {
  const { data } = await api.get(`${COURSES_PATH}/mine`)
  return data.courses
}

// El progreso no trae el nombre del curso: se busca en la lista de cursos del docente.
export async function fetchCourseProgress(courseId) {
  const [{ data }, courses] = await Promise.all([
    api.get(`${COURSES_PATH}/${courseId}/progress`),
    fetchCourses(),
  ])
  const course = courses.find(({ id }) => id === data.courseId)
  return { courseName: course?.name ?? 'Curso', students: data.students }
}

export async function fetchStudentPractices(courseId, studentId) {
  const { data } = await api.get(
    `${COURSES_PATH}/${courseId}/students/${studentId}/practice-sessions`,
  )
  return data
}
