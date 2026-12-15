const express = require('express')
const { list } = require('../controllers/topic.controller')
const { authenticate, authorize } = require('../middleware/auth')
const { ROLES } = require('../utils/constants')

const router = express.Router()

// docs/api.md §Temas.
router.get('/', authenticate, authorize(ROLES.TEACHER, ROLES.STUDENT), list)

module.exports = router
