const express = require('express')
const controller = require('../controllers/exercise.controller')
const { authenticate, authorize } = require('../middleware/auth')
const { ROLES } = require('../utils/constants')

const router = express.Router()

// docs/api.md §Ejercicios. Solo docentes; el autor del ejercicio lo comprueba el servicio (R-08).
router.use(authenticate, authorize(ROLES.TEACHER))

router.get('/', controller.list)
router.post('/', controller.create)
// Antes de /:id para que "topics" no se lea como un id.
router.get('/topics', controller.listTopics)
router.get('/:id', controller.getOne)
router.patch('/:id', controller.edit)
router.patch('/:id/publish', controller.publish)
router.patch('/:id/archive', controller.archive)

module.exports = router
