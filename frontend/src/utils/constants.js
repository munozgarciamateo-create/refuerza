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
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
})

// Errores del login cuyo mensaje del backend se puede mostrar tal cual (docs/api.md).
export const LOGIN_ERRORS_WITH_SAFE_MESSAGE = Object.freeze([
  HTTP_STATUS.UNAUTHORIZED,
  HTTP_STATUS.TOO_MANY_REQUESTS,
])

// Materias en el orden en que se muestran.
export const SUBJECT_LABELS = Object.freeze({
  math: 'Matemáticas',
  reading: 'Lectura',
  science: 'Ciencias',
})

// El nivel se muestra con palabras, no con números (docs/dominio.md §4).
export const LEVEL_LABELS = Object.freeze({
  1: 'Básico',
  2: 'Intermedio',
  3: 'Avanzado',
})

export const SESSION_STATUS = Object.freeze({
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
})

// Estado de un estudiante en un tema. Lo decide la API: no se recalcula con el porcentaje.
export const PROGRESS_STATUS = Object.freeze({
  OK: 'ok',
  NEEDS_REINFORCEMENT: 'needs_reinforcement',
  NO_PRACTICE: 'no_practice',
})

// La API manda las fechas en UTC y la interfaz las muestra en hora de Bolivia (docs/api.md).
export const DISPLAY_LOCALE = 'es-BO'
export const DISPLAY_TIME_ZONE = 'America/La_Paz'

// Reglas de una cuenta de estudiante (docs/dominio.md §3 y §4). El servidor las vuelve a revisar.
export const DISPLAY_NAME_MAX_LENGTH = 40
export const STUDENT_DISPLAY_NAME_PATTERN = /^\p{L}[\p{L}\p{M}'’ -]* \p{Lu}\.$/u
export const USERNAME_MIN_LENGTH = 4
export const USERNAME_MAX_LENGTH = 20
export const USERNAME_PATTERN = new RegExp(`^[a-z0-9._]{${USERNAME_MIN_LENGTH},${USERNAME_MAX_LENGTH}}$`)
export const MIN_PASSWORD_LENGTH = 8
export const MAX_PASSWORD_BYTES = 72

// Igual que en el backend (docs/dominio.md §4); el servidor lo vuelve a comprobar.
export const OBSERVATION_MAX_LENGTH = 500

// Reglas de un ejercicio (docs/dominio.md RN-02 y §4). El servidor las vuelve a revisar.
export const EXERCISE_TEXT_MIN_LENGTH = 10
export const EXERCISE_TEXT_MAX_LENGTH = 500
export const EXPLANATION_MAX_LENGTH = 120
export const OPTION_MAX_LENGTH = 100
export const OPTIONS_PER_EXERCISE = 4
export const MIN_LEVEL = 1
export const MIN_PUBLISHED_TO_PRACTICE = 5

export const EXERCISE_STATUS = Object.freeze({
  DRAFT: 'draft',
  PUBLISHED: 'published',
  ARCHIVED: 'archived',
})
export const EXERCISE_STATUS_LABELS = Object.freeze({
  [EXERCISE_STATUS.DRAFT]: 'Sin publicar',
  [EXERCISE_STATUS.PUBLISHED]: 'Publicado',
  [EXERCISE_STATUS.ARCHIVED]: 'Archivado',
})

export const MESSAGES = Object.freeze({
  INCOMPLETE_DATA: 'Escribe tu usuario y tu contraseña.',
  NO_CONNECTION: 'No pudimos conectarnos. Revisa tu internet e intenta de nuevo.',
  OFFLINE: 'Sin conexión. Revisa tu internet e intenta de nuevo.',
  UNEXPECTED: 'Algo salió mal. Intenta de nuevo.',
  PRACTICE_NOT_FOUND: 'No encontramos esta práctica.',
  PANEL_FORBIDDEN: 'No tienes permiso para ver esta información.',
  PANEL_NOT_FOUND: 'No encontramos esta información.',
  ACTION_FORBIDDEN: 'No tienes permiso para hacer esto.',
  CHECK_DATA: 'Revisa los datos e intenta de nuevo.',
  USERNAME_TAKEN: 'Ese usuario ya existe. Prueba con otro.',
  TOO_MANY_RESETS: 'Hiciste demasiados reinicios. Espera unos minutos.',
  INVALID_STUDENT_NAME: 'Escribe el nombre y la inicial del apellido con punto, como "Carla R."',
  INVALID_USERNAME: `Usa de ${USERNAME_MIN_LENGTH} a ${USERNAME_MAX_LENGTH} letras minúsculas sin tilde, números, punto o guion bajo.`,
  SHORT_PASSWORD: `Usa al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
  LONG_PASSWORD: 'La contraseña es demasiado larga.',
  EMPTY_OBSERVATION: 'Escribe la observación antes de guardar.',
  OBSERVATION_SAVED: 'Observación guardada.',
  EXERCISE_CHANGED: 'Este ejercicio ya cambió de estado. Vuelve a abrir la lista.',
  EXERCISE_PUBLISHED: 'Ejercicio publicado.',
  EXERCISE_ARCHIVED: 'Ejercicio archivado.',
  CHOOSE_TOPIC: 'Elige un tema.',
  CHOOSE_CORRECT_OPTION: 'Elige cuál es la opción correcta.',
  INVALID_STATEMENT: `Escribe entre ${EXERCISE_TEXT_MIN_LENGTH} y ${EXERCISE_TEXT_MAX_LENGTH} caracteres.`,
  INVALID_EXPLANATION: `Escribe entre ${EXERCISE_TEXT_MIN_LENGTH} y ${EXPLANATION_MAX_LENGTH} caracteres.`,
  EMPTY_OPTION: `Completa las ${OPTIONS_PER_EXERCISE} opciones.`,
  LONG_OPTION: `Cada opción puede tener hasta ${OPTION_MAX_LENGTH} caracteres.`,
  REPEATED_OPTION: 'Las opciones no pueden repetirse.',
  TOPIC_WITHOUT_EXERCISES: 'Este tema todavía no tiene ejercicios suficientes.',
})
