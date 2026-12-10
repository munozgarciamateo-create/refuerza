const healthService = require('../services/health.service')
const { HTTP_STATUS } = require('../utils/constants')

function getHealth(req, res) {
  const { isHealthy, body } = healthService.checkHealth()
  const status = isHealthy ? HTTP_STATUS.OK : HTTP_STATUS.SERVICE_UNAVAILABLE
  res.status(status).json(body)
}

module.exports = { getHealth }
