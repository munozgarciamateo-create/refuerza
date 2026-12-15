// Constantes de negocio (docs/dominio.md §4). Prohibido escribir estos números sueltos en la lógica.

const MIN_LEVEL = 1
const MAX_LEVEL = 3
const OPTIONS_PER_EXERCISE = 4
const PRACTICE_SESSION_SIZE = 6
const MIN_PUBLISHED_TO_PRACTICE = 5
const STREAK_TO_LEVEL_UP = 3
const STREAK_TO_LEVEL_DOWN = 2
const REINFORCEMENT_THRESHOLD_PERCENT = 60
const MIN_PASSWORD_LENGTH = 8
// bcrypt ignora lo que pasa de 72 bytes: una contraseña más larga se rechaza en vez de cortarse.
const MAX_PASSWORD_BYTES = 72
const BCRYPT_ROUNDS = 10
// Contraseña temporal (HU-09): sin caracteres que se confunden al copiarla a mano (0/o, 1/l/i).
const TEMP_PASSWORD_LENGTH = 10
const UNAMBIGUOUS_CHARACTERS = 'abcdefghjkmnpqrstuvwxyz23456789'
const DISPLAY_NAME_MIN_LENGTH = 2
const DISPLAY_NAME_MAX_LENGTH = 40
// Nombre + inicial del apellido con punto ("Carla R."): minimización de datos (RN-01).
const STUDENT_DISPLAY_NAME_PATTERN = /^\p{L}[\p{L}\p{M}'’ -]* \p{Lu}\.$/u
const EXERCISE_TEXT_MIN_LENGTH = 10
const EXERCISE_TEXT_MAX_LENGTH = 500
// Explicación: ~3 líneas cortas en un celular (~40 caracteres por línea a 16 px).
const EXPLANATION_MAX_LENGTH = 120
// Cada opción de respuesta. Con todos los textos al máximo, el ejercicio cabe en MAX_JSON_BODY_BYTES.
const OPTION_MAX_LENGTH = 100
const USERNAME_MIN_LENGTH = 4
const USERNAME_MAX_LENGTH = 20
const USERNAME_PATTERN = new RegExp(`^[a-z0-9._]{${USERNAME_MIN_LENGTH},${USERNAME_MAX_LENGTH}}$`)
const PERCENT_SCALE = 100

const JWT_ALGORITHM = 'HS256'
// Seguridad de la configuración (docs/security-plan.md R-01 y R-03, RNF-01).
const MIN_JWT_SECRET_LENGTH = 32
const SECONDS_PER_SECOND = 1
const SECONDS_PER_MINUTE = 60
const SECONDS_PER_HOUR = 3600
const MAX_JWT_EXPIRES_IN_HOURS = 2
const MAX_JWT_EXPIRES_IN_SECONDS = MAX_JWT_EXPIRES_IN_HOURS * SECONDS_PER_HOUR
const DEFAULT_JWT_EXPIRES_IN = `${MAX_JWT_EXPIRES_IN_HOURS}h`
const MS_PER_SECOND = 1000

// Límite de intentos de login (docs/security-plan.md R-07). Solo cuentan los fallos.
// Por cuenta (IP + login): frena adivinar la contraseña de una cuenta.
// Por IP, más amplio: frena probar muchas cuentas desde un mismo lugar sin bloquear un aula entera.
const LOGIN_RATE_WINDOW_MINUTES = 15
const LOGIN_RATE_WINDOW_MS = LOGIN_RATE_WINDOW_MINUTES * SECONDS_PER_MINUTE * MS_PER_SECOND
const MAX_FAILED_LOGINS_PER_ACCOUNT = 5
const MAX_FAILED_LOGINS_PER_IP = 50

// Reinicios de contraseña por docente (docs/security-plan.md R-14). Cuentan todos, también los fallidos.
const PASSWORD_RESET_WINDOW_MINUTES = 15
const PASSWORD_RESET_WINDOW_MS = PASSWORD_RESET_WINDOW_MINUTES * SECONDS_PER_MINUTE * MS_PER_SECOND
const MAX_PASSWORD_RESETS_PER_TEACHER = 10

// Proxies de confianza delante del servidor (TRUST_PROXY_HOPS). 0 = sin proxy: se usa la IP del socket.
const DEFAULT_TRUST_PROXY_HOPS = 0

// Tamaño máximo del cuerpo JSON (docs/security-plan.md R-05, RNF-03: peticiones < 5 KB).
const BYTES_PER_KB = 1024
const MAX_JSON_BODY_KB = 5
const MAX_JSON_BODY_BYTES = MAX_JSON_BODY_KB * BYTES_PER_KB

// Observaciones privadas del docente (HU-08). El máximo cabe en MAX_JSON_BODY_BYTES aunque cada
// carácter ocupe varios bytes.
const OBSERVATION_MIN_LENGTH = 1
const OBSERVATION_MAX_LENGTH = 500

// Cifrado de las observaciones (docs/security-plan.md R-13): AES-256-GCM.
const ENCRYPTION_KEY_BYTES = 32
const ENCRYPTION_IV_BYTES = 12
const ENCRYPTION_TAG_BYTES = 16

// Campos extra que un 409 puede mostrar (docs/security-plan.md R-06).
const CONFLICT_EXTRA_ALLOWED_FIELDS = Object.freeze(['sessionId'])

const HTTP_STATUS = Object.freeze({
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
})
const HTTP_CLIENT_ERROR_MIN = 400
const HTTP_CLIENT_ERROR_MAX = 499

const SUBJECTS = Object.freeze({ MATH: 'math', READING: 'reading', SCIENCE: 'science' })
const ROLES = Object.freeze({ TEACHER: 'teacher', STUDENT: 'student' })
const EXERCISE_STATUS = Object.freeze({
  DRAFT: 'draft',
  PUBLISHED: 'published',
  ARCHIVED: 'archived',
})
// Nivel con palabras para mostrar al estudiante (no "nivel 2").
const LEVEL_LABELS = Object.freeze({
  [MIN_LEVEL]: 'Básico',
  [MIN_LEVEL + 1]: 'Intermedio',
  [MAX_LEVEL]: 'Avanzado',
})
const SESSION_STATUS = Object.freeze({ IN_PROGRESS: 'in_progress', COMPLETED: 'completed' })
// Situación de un estudiante en un tema, para el panel del docente (HU-03).
const PROGRESS_STATUS = Object.freeze({
  OK: 'ok',
  NEEDS_REINFORCEMENT: 'needs_reinforcement',
  NO_PRACTICE: 'no_practice',
})

module.exports = {
  MIN_LEVEL,
  MAX_LEVEL,
  OPTIONS_PER_EXERCISE,
  PRACTICE_SESSION_SIZE,
  MIN_PUBLISHED_TO_PRACTICE,
  STREAK_TO_LEVEL_UP,
  STREAK_TO_LEVEL_DOWN,
  REINFORCEMENT_THRESHOLD_PERCENT,
  MIN_PASSWORD_LENGTH,
  MAX_PASSWORD_BYTES,
  BCRYPT_ROUNDS,
  TEMP_PASSWORD_LENGTH,
  UNAMBIGUOUS_CHARACTERS,
  DISPLAY_NAME_MIN_LENGTH,
  DISPLAY_NAME_MAX_LENGTH,
  STUDENT_DISPLAY_NAME_PATTERN,
  EXERCISE_TEXT_MIN_LENGTH,
  EXERCISE_TEXT_MAX_LENGTH,
  EXPLANATION_MAX_LENGTH,
  OPTION_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
  USERNAME_MAX_LENGTH,
  USERNAME_PATTERN,
  PERCENT_SCALE,
  JWT_ALGORITHM,
  MIN_JWT_SECRET_LENGTH,
  SECONDS_PER_SECOND,
  SECONDS_PER_MINUTE,
  SECONDS_PER_HOUR,
  MAX_JWT_EXPIRES_IN_HOURS,
  MAX_JWT_EXPIRES_IN_SECONDS,
  DEFAULT_JWT_EXPIRES_IN,
  MS_PER_SECOND,
  LOGIN_RATE_WINDOW_MINUTES,
  LOGIN_RATE_WINDOW_MS,
  MAX_FAILED_LOGINS_PER_ACCOUNT,
  MAX_FAILED_LOGINS_PER_IP,
  PASSWORD_RESET_WINDOW_MINUTES,
  PASSWORD_RESET_WINDOW_MS,
  MAX_PASSWORD_RESETS_PER_TEACHER,
  DEFAULT_TRUST_PROXY_HOPS,
  BYTES_PER_KB,
  MAX_JSON_BODY_KB,
  MAX_JSON_BODY_BYTES,
  OBSERVATION_MIN_LENGTH,
  OBSERVATION_MAX_LENGTH,
  ENCRYPTION_KEY_BYTES,
  ENCRYPTION_IV_BYTES,
  ENCRYPTION_TAG_BYTES,
  CONFLICT_EXTRA_ALLOWED_FIELDS,
  HTTP_STATUS,
  HTTP_CLIENT_ERROR_MIN,
  HTTP_CLIENT_ERROR_MAX,
  SUBJECTS,
  ROLES,
  EXERCISE_STATUS,
  LEVEL_LABELS,
  SESSION_STATUS,
  PROGRESS_STATUS,
}
