const express = require('express')
const { login, me } = require('../controllers/auth.controller')
const { authenticate, authorize } = require('../middleware/auth')
const { createLoginRateLimiters } = require('../middleware/rateLimit')
const { ROLES } = require('../utils/constants')

const router = express.Router()

// docs/api.md §Autenticación. Login público con límite de intentos (R-07). No hay registro (RN-01).
router.post('/login', ...createLoginRateLimiters(), login)
router.get('/me', authenticate, authorize(ROLES.TEACHER, ROLES.STUDENT), me)

module.exports = router
