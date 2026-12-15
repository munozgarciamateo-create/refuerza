const practiceService = require('../services/practice.service')
const { HTTP_STATUS } = require('../utils/constants')

// Síncronos: si el servicio lanza, Express pasa el error a errorHandler.
// El estudiante sale siempre del token (req.user.id), nunca del cuerpo ni de la URL.

function start(req, res) {
  const session = practiceService.startSession(req.user.id, req.body)
  res.status(HTTP_STATUS.CREATED).json({ session })
}

function listMine(req, res) {
  const sessions = practiceService.listSessions(req.user.id, { topicId: req.query.topicId })
  res.status(HTTP_STATUS.OK).json({ sessions })
}

function getOne(req, res) {
  const session = practiceService.getSession(req.user.id, req.params.id)
  res.status(HTTP_STATUS.OK).json({ session })
}

function next(req, res) {
  const question = practiceService.getNextQuestion(req.user.id, req.params.id)
  res.status(HTTP_STATUS.OK).json({ question })
}

function answer(req, res) {
  const { isCorrect, correctOption, explanation, session } = practiceService.answerQuestion(
    req.user.id,
    req.params.id,
    req.body,
  )
  res.status(HTTP_STATUS.OK).json({ isCorrect, correctOption, explanation, session })
}

module.exports = { start, listMine, getOne, next, answer }
