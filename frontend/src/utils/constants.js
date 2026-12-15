// Constantes del frontend (sin números ni textos mágicos repartidos por las vistas).

export const ROLES = Object.freeze({
  TEACHER: 'teacher',
  STUDENT: 'student',
})

// Nombre de la ruta inicial de cada rol.
export const HOME_BY_ROLE = Object.freeze({
  [ROLES.TEACHER]: 'docente',
  [ROLES.STUDENT]: 'temas',
})

export const TOKEN_STORAGE_KEY = 'refuerza_token'

export const LOGIN_PATH = '/auth/login'

export const HTTP_STATUS = Object.freeze({
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  TOO_MANY_REQUESTS: 429,
})

// Errores del login cuyo mensaje del backend se puede mostrar tal cual (docs/api.md).
export const LOGIN_ERRORS_WITH_SAFE_MESSAGE = Object.freeze([
  HTTP_STATUS.UNAUTHORIZED,
  HTTP_STATUS.TOO_MANY_REQUESTS,
])

export const MESSAGES = Object.freeze({
  INCOMPLETE_DATA: 'Escribe tu usuario y tu contraseña.',
  NO_CONNECTION: 'No pudimos conectarnos. Revisa tu internet e intenta de nuevo.',
})
