const studentService = require('../services/student.service')
const { HTTP_STATUS } = require('../utils/constants')

// Express 4 no captura promesas rechazadas: el error se pasa a next() a mano.
// El docente sale siempre del token (req.user.id), nunca de la URL ni del cuerpo.

async function create(req, res, next) {
  try {
    const student = await studentService.createStudent(req.user.id, req.params.id, req.body)
    res.status(HTTP_STATUS.CREATED).json({ student })
  } catch (err) {
    next(err)
  }
}

// no-store: la contraseña temporal se muestra una vez y no debe quedar en ninguna caché.
async function resetPassword(req, res, next) {
  try {
    const temporaryPassword = await studentService.resetPassword(
      req.user.id,
      req.params.id,
      req.params.studentId,
    )
    res.set('Cache-Control', 'no-store').status(HTTP_STATUS.OK).json({ temporaryPassword })
  } catch (err) {
    next(err)
  }
}

module.exports = { create, resetPassword }
