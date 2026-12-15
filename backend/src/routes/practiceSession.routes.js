const express = require('express')
const controller = require('../controllers/practiceSession.controller')
const { authenticate, authorize } = require('../middleware/auth')
const { ROLES } = require('../utils/constants')

const router = express.Router()

// docs/api.md §Práctica. Solo estudiantes; el dueño de la sesión lo comprueba el servicio (R-08).
router.use(authenticate, authorize(ROLES.STUDENT))

router.post('/', controller.start)
// Antes de /:id para que "mine" no se lea como un id.
router.get('/mine', controller.listMine)
router.get('/:id', controller.getOne)
router.get('/:id/next', controller.next)
router.post('/:id/answers', controller.answer)

module.exports = router
