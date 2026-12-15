const express = require('express')
const controller = require('../controllers/course.controller')
const studentController = require('../controllers/student.controller')
const observationController = require('../controllers/observation.controller')
const { authenticate, authorize } = require('../middleware/auth')
const { createPasswordResetRateLimiter } = require('../middleware/rateLimit')
const { ROLES } = require('../utils/constants')

const router = express.Router()

// docs/api.md §Panel del docente y §Estudiantes. Solo docentes; el dueño del curso lo comprueba el servicio (R-08).
router.use(authenticate, authorize(ROLES.TEACHER))

router.get('/mine', controller.listMine)
router.get('/:id/progress', controller.progress)
router.get('/:id/students/:studentId/practice-sessions', controller.studentPractices)
router.post('/:id/students', studentController.create)
router.post(
  '/:id/students/:studentId/password-reset',
  createPasswordResetRateLimiter(),
  studentController.resetPassword,
)
router.get('/:id/students/:studentId/observations', observationController.list)
router.post('/:id/students/:studentId/observations', observationController.create)

module.exports = router
