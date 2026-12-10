const express = require('express')
const { getHealth } = require('../controllers/health.controller')

const router = express.Router()

// Público (docs/api.md, Salud).
router.get('/', getHealth)

module.exports = router
