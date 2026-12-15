import { HTTP_STATUS, MESSAGES } from './constants.js'

// Mensajes propios por código HTTP; el texto del servidor nunca se muestra.
export const PRACTICE_ERRORS = Object.freeze({
  [HTTP_STATUS.FORBIDDEN]: MESSAGES.PRACTICE_NOT_FOUND,
  [HTTP_STATUS.NOT_FOUND]: MESSAGES.PRACTICE_NOT_FOUND,
})

export const START_ERRORS = Object.freeze({
  [HTTP_STATUS.CONFLICT]: MESSAGES.TOPIC_WITHOUT_EXERCISES,
})

export const PANEL_ERRORS = Object.freeze({
  [HTTP_STATUS.FORBIDDEN]: MESSAGES.PANEL_FORBIDDEN,
  [HTTP_STATUS.NOT_FOUND]: MESSAGES.PANEL_NOT_FOUND,
})

export function messageForError(error, messagesByStatus = {}) {
  if (!error.response) return MESSAGES.NO_CONNECTION
  return messagesByStatus[error.response.status] ?? MESSAGES.UNEXPECTED
}
