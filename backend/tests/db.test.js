const bcrypt = require('bcryptjs')
const { createDatabase } = require('../src/db/database')
const { runMigrations } = require('../src/db/migrations')
const { seedDatabase } = require('../src/db/seed')
const {
  MIN_LEVEL,
  MAX_LEVEL,
  OPTIONS_PER_EXERCISE,
  EXERCISE_TEXT_MIN_LENGTH,
  EXERCISE_TEXT_MAX_LENGTH,
  EXPLANATION_MAX_LENGTH,
  ROLES,
  EXERCISE_STATUS,
  SESSION_STATUS,
  ENCRYPTION_IV_BYTES,
  ENCRYPTION_TAG_BYTES,
} = require('../src/utils/constants')

const SEED_PASSWORDS = {
  teacher: process.env.SEED_TEACHER_PASSWORD,
  student: process.env.SEED_STUDENT_PASSWORD,
}
const TABLES = [
  'users',
  'courses',
  'topics',
  'exercises',
  'practice_sessions',
  'attempts',
  'student_observations',
]
const SEEDED_TOPICS = ['Fracciones', 'Ecuaciones lineales']
const EXERCISES_PER_LEVEL = 5

function countRows(db, table) {
  return db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count
}

function countAll(db) {
  return Object.fromEntries(TABLES.map((table) => [table, countRows(db, table)]))
}

function expectSqliteError(action, code) {
  expect(action).toThrowError(expect.objectContaining({ code }))
}

function idOf(db, sql, ...params) {
  return db.prepare(sql).get(...params).id
}

function insertSession(db, studentId, topicId, status = SESSION_STATUS.IN_PROGRESS) {
  return db
    .prepare(
      'INSERT INTO practice_sessions (student_id, topic_id, status, current_level) VALUES (?, ?, ?, ?)',
    )
    .run(studentId, topicId, status, MIN_LEVEL).lastInsertRowid
}

function insertAttempt(db, sessionId, exerciseId) {
  return db
    .prepare(
      `INSERT INTO attempts (session_id, exercise_id, chosen_option, is_correct, level_at_attempt)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(sessionId, exerciseId, 0, 1, MIN_LEVEL)
}

describe('db: conexión y migraciones', () => {
  let db

  beforeEach(() => {
    db = createDatabase(':memory:')
    runMigrations(db)
  })

  afterEach(() => db.close())

  it('crea las 7 tablas y el índice de una sesión in_progress por tema', () => {
    const names = db
      .prepare("SELECT name FROM sqlite_master WHERE type IN ('table', 'index')")
      .all()
      .map((row) => row.name)

    expect(names).toEqual(expect.arrayContaining([...TABLES, 'uq_sessions_one_in_progress']))
  })

  it('activa foreign_keys', () => {
    expect(db.pragma('foreign_keys', { simple: true })).toBe(1)
  })

  it('las migraciones se pueden ejecutar dos veces', () => {
    expect(() => runMigrations(db)).not.toThrow()
  })
})

describe('db: columna total_questions en una base creada antes de HU-02a', () => {
  const columnNames = (db) =>
    db.pragma('table_info(practice_sessions)').map((column) => column.name)

  it('la agrega una sola vez y conserva la tabla', () => {
    const db = createDatabase(':memory:')
    runMigrations(db)
    expect(columnNames(db)).toContain('total_questions')

    db.exec('ALTER TABLE practice_sessions DROP COLUMN total_questions')
    runMigrations(db)
    runMigrations(db)
    expect(columnNames(db).filter((name) => name === 'total_questions')).toHaveLength(1)
    db.close()
  })
})

describe('db: semilla ficticia', () => {
  let db

  beforeAll(() => {
    db = createDatabase(':memory:')
    runMigrations(db)
    seedDatabase(db, SEED_PASSWORDS)
  })

  afterAll(() => db.close())

  it('crea 2 docentes, 3 estudiantes, 2 cursos y 2 temas', () => {
    const countRole = (role) =>
      db.prepare('SELECT COUNT(*) AS count FROM users WHERE role = ?').get(role).count

    expect(countRole(ROLES.TEACHER)).toBe(2)
    expect(countRole(ROLES.STUDENT)).toBe(3)
    expect(countRows(db, 'courses')).toBe(2)
    expect(countRows(db, 'topics')).toBe(2)
  })

  it.each(SEEDED_TOPICS)('"%s" tiene 5 ejercicios publicados en cada nivel', (topicName) => {
    const topicId = idOf(db, 'SELECT id FROM topics WHERE name = ?', topicName)
    for (let level = MIN_LEVEL; level <= MAX_LEVEL; level++) {
      const { count } = db
        .prepare(
          'SELECT COUNT(*) AS count FROM exercises WHERE topic_id = ? AND level = ? AND status = ?',
        )
        .get(topicId, level, EXERCISE_STATUS.PUBLISHED)
      expect(count).toBe(EXERCISES_PER_LEVEL)
    }
  })

  it('cada ejercicio cumple RN-02 (opciones, respuesta, textos)', () => {
    const exercises = db.prepare('SELECT * FROM exercises').all()

    for (const exercise of exercises) {
      const options = JSON.parse(exercise.options)
      const opcionesNoVacias = options.every((option) => option.trim().length > 0)

      expect(options).toHaveLength(OPTIONS_PER_EXERCISE)
      expect(new Set(options).size).toBe(OPTIONS_PER_EXERCISE)
      expect(opcionesNoVacias).toBe(true)
      expect(exercise.correct_option).toBeGreaterThanOrEqual(0)
      expect(exercise.correct_option).toBeLessThan(OPTIONS_PER_EXERCISE)
      const textLimits = [
        [exercise.statement, EXERCISE_TEXT_MAX_LENGTH],
        [exercise.explanation, EXPLANATION_MAX_LENGTH],
      ]
      for (const [text, maxLength] of textLimits) {
        expect(text.trim().length).toBeGreaterThanOrEqual(EXERCISE_TEXT_MIN_LENGTH)
        expect(text.trim().length).toBeLessThanOrEqual(maxLength)
      }
    }
  })

  it('guarda contraseñas con bcrypt (nunca en claro)', () => {
    const student = db.prepare('SELECT password_hash FROM users WHERE username = ?').get('ana.q')
    const teacher = db
      .prepare('SELECT password_hash FROM users WHERE email = ?')
      .get('rosa.vargas@refuerza.test')

    expect(bcrypt.compareSync(SEED_PASSWORDS.student, student.password_hash)).toBe(true)
    expect(bcrypt.compareSync(SEED_PASSWORDS.teacher, teacher.password_hash)).toBe(true)
    expect(student.password_hash).not.toBe(SEED_PASSWORDS.student)
  })

  it('asigna cada estudiante a su curso', () => {
    const courseOf = (username) =>
      db
        .prepare(
          'SELECT c.name FROM users u JOIN courses c ON c.id = u.course_id WHERE u.username = ?',
        )
        .get(username).name

    expect(courseOf('ana.q')).toBe('3ro de Secundaria A')
    expect(courseOf('luis.m')).toBe('3ro de Secundaria A')
    expect(courseOf('sofia.c')).toBe('4to de Secundaria B')
  })

  it('es idempotente: ejecutarla otra vez no duplica datos', () => {
    const before = countAll(db)
    seedDatabase(db, SEED_PASSWORDS)
    expect(countAll(db)).toEqual(before)
  })
})

describe('db: restricciones', () => {
  let db
  let studentId
  let topicId
  let exerciseId

  beforeAll(() => {
    db = createDatabase(':memory:')
    runMigrations(db)
    seedDatabase(db, SEED_PASSWORDS)
    studentId = idOf(db, 'SELECT id FROM users WHERE username = ?', 'ana.q')
    topicId = idOf(db, 'SELECT id FROM topics WHERE name = ?', 'Fracciones')
    exerciseId = idOf(db, 'SELECT id FROM exercises WHERE topic_id = ? LIMIT 1', topicId)
  })

  afterAll(() => db.close())

  it('CHECK rechaza un role inválido', () => {
    const insertAdmin = () =>
      db
        .prepare('INSERT INTO users (role, display_name, email, password_hash) VALUES (?, ?, ?, ?)')
        .run('admin', 'Admin Ficticio', 'admin@refuerza.test', 'hash')

    expectSqliteError(insertAdmin, 'SQLITE_CONSTRAINT_CHECK')
  })

  it('CHECK rechaza un estudiante sin curso', () => {
    const insertStudent = () =>
      db
        .prepare(
          'INSERT INTO users (role, display_name, username, password_hash) VALUES (?, ?, ?, ?)',
        )
        .run(ROLES.STUDENT, 'Eva R.', 'eva.r', 'hash')

    expectSqliteError(insertStudent, 'SQLITE_CONSTRAINT_CHECK')
  })

  it('CHECK rechaza una materia inválida', () => {
    const insertTopic = () =>
      db.prepare('INSERT INTO topics (subject, name) VALUES (?, ?)').run('history', 'Incas')

    expectSqliteError(insertTopic, 'SQLITE_CONSTRAINT_CHECK')
  })

  it('CHECK rechaza un nivel fuera de rango y un estado inválido', () => {
    const exercise = db.prepare('SELECT * FROM exercises WHERE id = ?').get(exerciseId)
    const insertExercise = (level, status) => () =>
      db
        .prepare(
          `INSERT INTO exercises
             (topic_id, level, statement, options, correct_option, explanation, status, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          topicId,
          level,
          exercise.statement,
          exercise.options,
          0,
          exercise.explanation,
          status,
          exercise.created_by,
        )

    expectSqliteError(insertExercise(MAX_LEVEL + 1, EXERCISE_STATUS.DRAFT), 'SQLITE_CONSTRAINT_CHECK')
    expectSqliteError(insertExercise(MIN_LEVEL, 'deleted'), 'SQLITE_CONSTRAINT_CHECK')
  })

  it('UNIQUE rechaza un segundo intento del mismo ejercicio en la sesión (RN-06)', () => {
    const sessionId = insertSession(db, studentId, topicId, SESSION_STATUS.COMPLETED)
    insertAttempt(db, sessionId, exerciseId)

    expectSqliteError(() => insertAttempt(db, sessionId, exerciseId), 'SQLITE_CONSTRAINT_UNIQUE')
  })

  it('solo permite una sesión in_progress por estudiante y tema (RN-04)', () => {
    const otherTopicId = idOf(db, 'SELECT id FROM topics WHERE name = ?', 'Ecuaciones lineales')
    const firstId = insertSession(db, studentId, otherTopicId)

    expectSqliteError(() => insertSession(db, studentId, otherTopicId), 'SQLITE_CONSTRAINT_UNIQUE')

    db.prepare('UPDATE practice_sessions SET status = ? WHERE id = ?').run(
      SESSION_STATUS.COMPLETED,
      firstId,
    )
    expect(() => insertSession(db, studentId, otherTopicId)).not.toThrow()
  })

  it('FOREIGN KEY rechaza un intento de una sesión inexistente', () => {
    const missingSessionId = 999999

    expectSqliteError(
      () => insertAttempt(db, missingSessionId, exerciseId),
      'SQLITE_CONSTRAINT_FOREIGNKEY',
    )
  })

  describe('observaciones cifradas (HU-08)', () => {
    const insertObservation = (overrides = {}) => {
      const row = {
        studentId,
        ciphertext: Buffer.from('x'),
        iv: Buffer.alloc(ENCRYPTION_IV_BYTES),
        authTag: Buffer.alloc(ENCRYPTION_TAG_BYTES),
        ...overrides,
      }
      const teacherId = idOf(db, 'SELECT id FROM users WHERE role = ? LIMIT 1', ROLES.TEACHER)
      return db
        .prepare(
          `INSERT INTO student_observations (student_id, teacher_id, ciphertext, iv, auth_tag)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .run(row.studentId, teacherId, row.ciphertext, row.iv, row.authTag)
    }

    it('acepta un registro cifrado completo', () => {
      expect(() => insertObservation()).not.toThrow()
    })

    it.each([
      ['texto en vez de bytes', { ciphertext: 'texto plano' }],
      ['contenido vacío', { ciphertext: Buffer.alloc(0) }],
      ['IV de otro largo', { iv: Buffer.alloc(ENCRYPTION_IV_BYTES - 1) }],
      ['etiqueta recortada', { authTag: Buffer.alloc(ENCRYPTION_TAG_BYTES - 1) }],
    ])('CHECK rechaza %s', (_caso, overrides) => {
      expectSqliteError(() => insertObservation(overrides), 'SQLITE_CONSTRAINT_CHECK')
    })

    it('FOREIGN KEY rechaza un estudiante inexistente', () => {
      expectSqliteError(
        () => insertObservation({ studentId: 999999 }),
        'SQLITE_CONSTRAINT_FOREIGNKEY',
      )
    })
  })
})

describe('db: correos de docentes en minúsculas (HU-06)', () => {
  let db

  beforeEach(() => {
    db = createDatabase(':memory:')
    runMigrations(db)
  })

  afterEach(() => db.close())

  const insertTeacher = (email) =>
    db
      .prepare('INSERT INTO users (role, display_name, email, password_hash) VALUES (?, ?, ?, ?)')
      .run(ROLES.TEACHER, 'Prof. Ficticio', email, 'sin-clave')
  const emails = () =>
    db
      .prepare('SELECT email FROM users WHERE email IS NOT NULL ORDER BY id')
      .all()
      .map((row) => row.email)

  it('la migración corrige los correos guardados con mayúsculas', () => {
    insertTeacher('Docente.Ficticio@Refuerza.TEST')
    runMigrations(db)
    runMigrations(db)
    expect(emails()).toEqual(['docente.ficticio@refuerza.test'])
  })

  it('si el correo en minúsculas ya existe, la migración no falla ni borra nada', () => {
    insertTeacher('docente@refuerza.test')
    insertTeacher('Docente@refuerza.test')
    expect(() => runMigrations(db)).not.toThrow()
    expect(emails()).toHaveLength(2)
  })

  it('la semilla guarda los correos en minúsculas', () => {
    const { TEACHERS } = require('../src/db/seed-data')
    const original = TEACHERS[0].email
    TEACHERS[0].email = original.toUpperCase()
    try {
      seedDatabase(db, SEED_PASSWORDS)
    } finally {
      TEACHERS[0].email = original
    }
    expect(emails()).toContain(original)
    expect(emails()).not.toContain(original.toUpperCase())
  })
})
