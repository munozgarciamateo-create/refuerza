const topicService = require('../services/topic.service')
const { HTTP_STATUS } = require('../utils/constants')

// Síncrono: si el servicio lanza, Express pasa el error a errorHandler.
function list(req, res) {
  res.status(HTTP_STATUS.OK).json({ topics: topicService.listTopics() })
}

module.exports = { list }
