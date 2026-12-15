const authService = require('../services/auth.service')
const { HTTP_STATUS } = require('../utils/constants')

// Express 4 no captura promesas rechazadas: el error se pasa a next() a mano.
async function login(req, res, next) {
  try {
    const { token, user } = await authService.login(req.body)
    res.status(HTTP_STATUS.OK).json({ token, user })
  } catch (err) {
    next(err)
  }
}

function me(req, res, next) {
  try {
    res.status(HTTP_STATUS.OK).json({ user: authService.getCurrentUser(req.user.id) })
  } catch (err) {
    next(err)
  }
}

module.exports = { login, me }
