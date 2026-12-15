const exerciseService = require('../services/exercise.service')
const { HTTP_STATUS } = require('../utils/constants')

// Síncronos: si el servicio lanza, Express pasa el error a errorHandler.
// El docente sale siempre del token (req.user.id), nunca de la URL ni del cuerpo.

function listTopics(req, res) {
  res.status(HTTP_STATUS.OK).json({ topics: exerciseService.listTopics() })
}

function list(req, res) {
  const exercises = exerciseService.listExercises(req.user.id, req.query)
  res.status(HTTP_STATUS.OK).json({ exercises })
}

function getOne(req, res) {
  const exercise = exerciseService.getExercise(req.user.id, req.params.id)
  res.status(HTTP_STATUS.OK).json({ exercise })
}

function create(req, res) {
  const exercise = exerciseService.createExercise(req.user.id, req.body)
  res.status(HTTP_STATUS.CREATED).json({ exercise })
}

function edit(req, res) {
  const exercise = exerciseService.editExercise(req.user.id, req.params.id, req.body)
  res.status(HTTP_STATUS.OK).json({ exercise })
}

function publish(req, res) {
  const exercise = exerciseService.publishExercise(req.user.id, req.params.id)
  res.status(HTTP_STATUS.OK).json({ exercise })
}

function archive(req, res) {
  const exercise = exerciseService.archiveExercise(req.user.id, req.params.id)
  res.status(HTTP_STATUS.OK).json({ exercise })
}

module.exports = { listTopics, list, getOne, create, edit, publish, archive }
