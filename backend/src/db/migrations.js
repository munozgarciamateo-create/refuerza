const {
  MIN_LEVEL,
  MAX_LEVEL,
  OPTIONS_PER_EXERCISE,
  PRACTICE_SESSION_SIZE,
  DISPLAY_NAME_MIN_LENGTH,
  DISPLAY_NAME_MAX_LENGTH,
  SUBJECTS,
  ROLES,
  EXERCISE_STATUS,
  SESSION_STATUS,
  ENCRYPTION_IV_BYTES,
  ENCRYPTION_TAG_BYTES,
} = require('../utils/constants')

// Solo para valores internos de constants.js (nunca entrada del usuario).
function sqlList(values) {
  return Object.values(values)
    .map((value) => `'${value}'`)
    .join(', ')
}

const LAST_OPTION_INDEX = OPTIONS_PER_EXERCISE - 1
const LEVEL_RANGE = `BETWEEN ${MIN_LEVEL} AND ${MAX_LEVEL}`
const OPTION_RANGE = `BETWEEN 0 AND ${LAST_OPTION_INDEX}`
const BOOLEAN_VALUES = 'IN (0, 1)'
// Preguntas que tendrá la sesión, fijadas al crearla (RN-08).
const TOTAL_QUESTIONS_COLUMN = `total_questions INTEGER NOT NULL DEFAULT ${PRACTICE_SESSION_SIZE}
                        CHECK (total_questions BETWEEN 1 AND ${PRACTICE_SESSION_SIZE})`

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    role          TEXT    NOT NULL CHECK (role IN (${sqlList(ROLES)})),
    display_name  TEXT    NOT NULL CHECK (length(display_name) BETWEEN ${DISPLAY_NAME_MIN_LENGTH} AND ${DISPLAY_NAME_MAX_LENGTH}),
    email         TEXT    UNIQUE,
    username      TEXT    UNIQUE,
    password_hash TEXT    NOT NULL,
    course_id     INTEGER REFERENCES courses(id),
    created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
    CHECK (
      (role = '${ROLES.TEACHER}' AND email IS NOT NULL AND username IS NULL AND course_id IS NULL)
      OR
      (role = '${ROLES.STUDENT}' AND username IS NOT NULL AND email IS NULL AND course_id IS NOT NULL)
    )
  );

  CREATE TABLE IF NOT EXISTS courses (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT    NOT NULL,
    teacher_id INTEGER NOT NULL REFERENCES users(id),
    UNIQUE (teacher_id, name)
  );

  CREATE TABLE IF NOT EXISTS topics (
    id      INTEGER PRIMARY KEY AUTOINCREMENT,
    subject TEXT    NOT NULL CHECK (subject IN (${sqlList(SUBJECTS)})),
    name    TEXT    NOT NULL,
    UNIQUE (subject, name)
  );

  CREATE TABLE IF NOT EXISTS exercises (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    topic_id       INTEGER NOT NULL REFERENCES topics(id),
    level          INTEGER NOT NULL CHECK (level ${LEVEL_RANGE}),
    statement      TEXT    NOT NULL,
    options        TEXT    NOT NULL
                   CHECK (json_valid(options) AND json_array_length(options) = ${OPTIONS_PER_EXERCISE}),
    correct_option INTEGER NOT NULL CHECK (correct_option ${OPTION_RANGE}),
    explanation    TEXT    NOT NULL,
    status         TEXT    NOT NULL DEFAULT '${EXERCISE_STATUS.DRAFT}'
                   CHECK (status IN (${sqlList(EXERCISE_STATUS)})),
    created_by     INTEGER NOT NULL REFERENCES users(id),
    created_at     TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at     TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS practice_sessions (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id          INTEGER NOT NULL REFERENCES users(id),
    topic_id            INTEGER NOT NULL REFERENCES topics(id),
    status              TEXT    NOT NULL DEFAULT '${SESSION_STATUS.IN_PROGRESS}'
                        CHECK (status IN (${sqlList(SESSION_STATUS)})),
    current_level       INTEGER NOT NULL CHECK (current_level ${LEVEL_RANGE}),
    current_exercise_id INTEGER REFERENCES exercises(id),
    correct_streak      INTEGER NOT NULL DEFAULT 0 CHECK (correct_streak >= 0),
    wrong_streak        INTEGER NOT NULL DEFAULT 0 CHECK (wrong_streak >= 0),
    answered_count      INTEGER NOT NULL DEFAULT 0 CHECK (answered_count >= 0),
    correct_count       INTEGER NOT NULL DEFAULT 0
                        CHECK (correct_count BETWEEN 0 AND answered_count),
    ${TOTAL_QUESTIONS_COLUMN},
    final_level         INTEGER CHECK (final_level IS NULL OR final_level ${LEVEL_RANGE}),
    needs_reinforcement INTEGER
                        CHECK (needs_reinforcement IS NULL OR needs_reinforcement ${BOOLEAN_VALUES}),
    started_at          TEXT    NOT NULL DEFAULT (datetime('now')),
    completed_at        TEXT
  );

  CREATE TABLE IF NOT EXISTS attempts (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id       INTEGER NOT NULL REFERENCES practice_sessions(id),
    exercise_id      INTEGER NOT NULL REFERENCES exercises(id),
    chosen_option    INTEGER NOT NULL CHECK (chosen_option ${OPTION_RANGE}),
    is_correct       INTEGER NOT NULL CHECK (is_correct ${BOOLEAN_VALUES}),
    level_at_attempt INTEGER NOT NULL CHECK (level_at_attempt ${LEVEL_RANGE}),
    answered_at      TEXT    NOT NULL DEFAULT (datetime('now')),
    UNIQUE (session_id, exercise_id)
  );

  -- HU-08: solo bytes cifrados (AES-256-GCM); el texto plano nunca llega a la base.
  CREATE TABLE IF NOT EXISTS student_observations (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL REFERENCES users(id),
    teacher_id INTEGER NOT NULL REFERENCES users(id),
    ciphertext BLOB    NOT NULL CHECK (typeof(ciphertext) = 'blob' AND length(ciphertext) > 0),
    iv         BLOB    NOT NULL CHECK (typeof(iv) = 'blob' AND length(iv) = ${ENCRYPTION_IV_BYTES}),
    auth_tag   BLOB    NOT NULL CHECK (typeof(auth_tag) = 'blob' AND length(auth_tag) = ${ENCRYPTION_TAG_BYTES}),
    created_at TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_users_course           ON users(course_id);
  CREATE INDEX IF NOT EXISTS idx_courses_teacher        ON courses(teacher_id);
  CREATE INDEX IF NOT EXISTS idx_exercises_pick         ON exercises(topic_id, status, level);
  CREATE INDEX IF NOT EXISTS idx_sessions_student_topic ON practice_sessions(student_id, topic_id, status);
  CREATE UNIQUE INDEX IF NOT EXISTS uq_sessions_one_in_progress
    ON practice_sessions(student_id, topic_id) WHERE status = '${SESSION_STATUS.IN_PROGRESS}';
  CREATE INDEX IF NOT EXISTS idx_attempts_session       ON attempts(session_id);
  CREATE INDEX IF NOT EXISTS idx_observations_student   ON student_observations(student_id, teacher_id);
`

// CREATE TABLE IF NOT EXISTS no cambia una tabla que ya existe: las bases creadas antes de HU-02a
// reciben la columna aquí.
function ensureTotalQuestionsColumn(db) {
  const columns = db.pragma('table_info(practice_sessions)')
  const yaExiste = columns.some((column) => column.name === 'total_questions')
  if (yaExiste) return
  db.exec(`ALTER TABLE practice_sessions ADD COLUMN ${TOTAL_QUESTIONS_COLUMN}`)
}

// HU-06: el login busca el correo en minúsculas, así que uno guardado con mayúsculas no podría entrar.
// OR IGNORE: si ya existe el mismo correo en minúsculas, la fila queda como está.
function lowercaseTeacherEmails(db) {
  db.exec('UPDATE OR IGNORE users SET email = lower(email) WHERE email <> lower(email)')
}

function runMigrations(db) {
  db.exec(SCHEMA)
  ensureTotalQuestionsColumn(db)
  lowercaseTeacherEmails(db)
}

module.exports = { runMigrations, SCHEMA }
