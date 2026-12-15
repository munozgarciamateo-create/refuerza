const observationService = require('../services/observation.service')
const { HTTP_STATUS } = require('../utils/constants')

// Síncronos: si el servicio lanza, Express pasa el error a errorHandler.
// El docente sale siempre del token (req.user.id), nunca de la URL ni del cuerpo.

function list(req, res) {
  const { id, studentId } = req.params
  const observations = observationService.listObservations(req.user.id, id, studentId)
  res.status(HTTP_STATUS.OK).json({ observations })
}

function create(req, res) {
  const { id, studentId } = req.params
  const observation = observationService.createObservation(req.user.id, id, studentId, req.body)
  res.status(HTTP_STATUS.CREATED).json({ observation })
}

module.exports = { list, create }
