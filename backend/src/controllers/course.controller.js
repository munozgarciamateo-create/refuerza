const courseService = require('../services/course.service')
const { HTTP_STATUS } = require('../utils/constants')

// Síncronos: si el servicio lanza, Express pasa el error a errorHandler.
// El docente sale siempre del token (req.user.id), nunca de la URL.

function listMine(req, res) {
  res.status(HTTP_STATUS.OK).json({ courses: courseService.listCourses(req.user.id) })
}

function progress(req, res) {
  const { courseId, students } = courseService.getCourseProgress(req.user.id, req.params.id, {
    topicId: req.query.topicId,
  })
  res.status(HTTP_STATUS.OK).json({ courseId, students })
}

function studentPractices(req, res) {
  const { student, sessions } = courseService.getStudentPractices(
    req.user.id,
    req.params.id,
    req.params.studentId,
  )
  res.status(HTTP_STATUS.OK).json({ student, sessions })
}

module.exports = { listMine, progress, studentPractices }
