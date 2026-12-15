const {
  isValidOptionIndex,
  isValidLevel,
  validateExercise,
  validateChosenOption,
  isValidUsername,
  assertValid,
  calculateAccuracyPercent,
  needsReinforcement,
  clampLevel,
  parseId,
  parseValidId,
  validateId,
  validateAnswerInput,
} = require('../src/utils/validators')
const { ValidationError } = require('../src/utils/errors')
const {
  MIN_LEVEL,
  MAX_LEVEL,
  EXERCISE_TEXT_MIN_LENGTH,
  EXERCISE_TEXT_MAX_LENGTH,
  EXPLANATION_MAX_LENGTH,
  OPTION_MAX_LENGTH,
  LEVEL_LABELS,
} = require('../src/utils/constants')

// Ejercicio ficticio válido; cada prueba cambia solo lo que necesita.
function buildExercise(overrides = {}) {
  return {
    topicId: 1,
    level: 2,
    statement: '¿Cuánto es 1/2 + 1/4?',
    options: ['2/6', '3/4', '1/8', '2/4'],
    correctOption: 1,
    explanation: 'Se convierte 1/2 en 2/4 y se suma: 2/4 + 1/4 = 3/4.',
    ...overrides,
  }
}

function fieldsWithErrors(input) {
  return validateExercise(input).map((detail) => detail.field)
}

describe('isValidOptionIndex / validateChosenOption (RN-06)', () => {
  it.each([0, 3])('%j es válido', (value) => {
    expect(isValidOptionIndex(value)).toBe(true)
    expect(validateChosenOption(value)).toEqual([])
  })

  it.each([-1, 4, '1', 1.5, null, undefined])('%j es inválido', (value) => {
    expect(isValidOptionIndex(value)).toBe(false)
    expect(validateChosenOption(value)).toEqual([
      { field: 'chosenOption', message: 'Debe estar entre 0 y 3' },
    ])
  })
})

describe('isValidLevel', () => {
  it.each([1, 2, 3])('%j es válido', (value) => expect(isValidLevel(value)).toBe(true))
  it.each([0, 4, 1.5, '2'])('%j es inválido', (value) => expect(isValidLevel(value)).toBe(false))
})

describe('LEVEL_LABELS (nivel con palabras)', () => {
  it('tiene una etiqueta para cada nivel válido', () => {
    const levels = Object.keys(LEVEL_LABELS).map(Number)
    expect(levels).toHaveLength(MAX_LEVEL - MIN_LEVEL + 1)
    expect(levels.every(isValidLevel)).toBe(true)
  })

  it('1 Básico, 2 Intermedio, 3 Avanzado', () => {
    expect(LEVEL_LABELS).toEqual({ 1: 'Básico', 2: 'Intermedio', 3: 'Avanzado' })
  })
})

describe('validateExercise (RN-02)', () => {
  it('un ejercicio válido no tiene errores', () => {
    expect(validateExercise(buildExercise())).toEqual([])
  })

  describe.each([
    ['statement', EXERCISE_TEXT_MAX_LENGTH],
    ['explanation', EXPLANATION_MAX_LENGTH],
  ])('%s: límites de longitud (máx. %i)', (field, maxLength) => {
    it.each([EXERCISE_TEXT_MIN_LENGTH, maxLength])('%i caracteres → válido', (length) => {
      expect(fieldsWithErrors(buildExercise({ [field]: 'a'.repeat(length) }))).toEqual([])
    })

    it.each([EXERCISE_TEXT_MIN_LENGTH - 1, maxLength + 1])('%i caracteres → inválido', (length) => {
      expect(fieldsWithErrors(buildExercise({ [field]: 'a'.repeat(length) }))).toEqual([field])
    })

    it('solo espacios → inválido (se mide tras trim)', () => {
      expect(fieldsWithErrors(buildExercise({ [field]: ' '.repeat(12) }))).toEqual([field])
    })
  })

  it.each([
    ['opciones repetidas', ['1/2', '1/2', '3/4', '1/8']],
    ['repetidas tras trim', ['1/2', ' 1/2 ', '3/4', '1/8']],
    ['3 opciones', ['1/2', '3/4', '1/8']],
    ['5 opciones', ['1/2', '3/4', '1/8', '2/4', '5/4']],
    ['una opción vacía', ['1/2', '', '3/4', '1/8']],
    ['una opción de solo espacios', ['1/2', '   ', '3/4', '1/8']],
    ['una opción no texto', ['1/2', 3, '3/4', '1/8']],
    ['options no es arreglo', '1/2,3/4,1/8,2/4'],
  ])('%s → error en options', (_case, options) => {
    expect(fieldsWithErrors(buildExercise({ options }))).toEqual(['options'])
  })

  it('cada opción puede medir hasta OPTION_MAX_LENGTH, sin contar los espacios de los extremos', () => {
    const optionsWith = (last) => ({ options: ['a', 'b', 'c', last] })
    const longest = 'x'.repeat(OPTION_MAX_LENGTH)
    expect(fieldsWithErrors(buildExercise(optionsWith(` ${longest} `)))).toEqual([])
    expect(fieldsWithErrors(buildExercise(optionsWith(`${longest}x`)))).toEqual(['options'])
  })

  it('distingue mayúsculas en las opciones (x ≠ X)', () => {
    expect(fieldsWithErrors(buildExercise({ options: ['x', 'X', 'y', 'Y'] }))).toEqual([])
  })

  it.each([-1, 4, '1'])('correctOption %j → error', (correctOption) => {
    expect(fieldsWithErrors(buildExercise({ correctOption }))).toEqual(['correctOption'])
  })

  it.each([0, 4])('level %j → error', (level) => {
    expect(fieldsWithErrors(buildExercise({ level }))).toEqual(['level'])
  })

  it.each([undefined, 0, '1'])('topicId %j → error', (topicId) => {
    expect(fieldsWithErrors(buildExercise({ topicId }))).toEqual(['topicId'])
  })

  it('un objeto vacío reporta todos los campos', () => {
    expect(fieldsWithErrors({})).toEqual([
      'topicId',
      'level',
      'statement',
      'explanation',
      'options',
      'correctOption',
    ])
  })
})

describe('isValidUsername (RN-01)', () => {
  it.each(['ana.q', 'abcd', 'a'.repeat(20), 'luis_m.2'])('%j es válido', (value) => {
    expect(isValidUsername(value)).toBe(true)
  })

  it.each(['abc', 'a'.repeat(21), 'Ana.Q', 'ana-q', 'ana q', '', null, 1234])(
    '%j es inválido',
    (value) => expect(isValidUsername(value)).toBe(false),
  )
})

describe('assertValid', () => {
  it('no lanza sin detalles', () => {
    expect(() => assertValid([])).not.toThrow()
  })

  it('lanza ValidationError con los detalles', () => {
    const details = [{ field: 'level', message: 'Debe estar entre 1 y 3' }]
    expect(() => assertValid(details)).toThrow(ValidationError)
    try {
      assertValid(details)
    } catch (error) {
      expect(error.details).toEqual(details)
      expect(error.status).toBe(400)
    }
  })
})

describe('calculateAccuracyPercent', () => {
  it.each([
    [6, 10, 60],
    [5, 10, 50],
    [2, 3, 67],
    [0, 10, 0],
    [10, 10, 100],
  ])('%i/%i → %i', (correct, answered, expected) => {
    expect(calculateAccuracyPercent(correct, answered)).toBe(expected)
  })

  it('borde: 0 respuestas → null, sin NaN ni excepción', () => {
    let result
    expect(() => {
      result = calculateAccuracyPercent(0, 0)
    }).not.toThrow()
    expect(result).toBeNull()
    expect(Number.isNaN(result)).toBe(false)
  })
})

describe('needsReinforcement (RN-08)', () => {
  it.each([
    [6, 10, false], // 60 % exacto: NO necesita refuerzo
    [5, 10, true], // 50 %: SÍ
    [10, 10, false],
    [0, 10, true],
    [179, 300, true], // 59,67 %
    [121, 200, false], // 60,5 %
  ])('%i/%i → %j', (correct, answered, expected) => {
    expect(needsReinforcement(correct, answered)).toBe(expected)
  })

  it('borde: 59,5 % se muestra como 60 pero SÍ necesita refuerzo', () => {
    expect(calculateAccuracyPercent(119, 200)).toBe(60)
    expect(needsReinforcement(119, 200)).toBe(true)
  })

  it('borde: 0 respuestas → null (ni true ni false)', () => {
    expect(needsReinforcement(0, 0)).toBeNull()
  })
})

describe('clampLevel', () => {
  it.each([
    [0, 1],
    [4, 3],
    [1, 1],
    [2, 2],
    [3, 3],
  ])('%i → %i', (level, expected) => {
    expect(clampLevel(level)).toBe(expected)
  })
})

describe('parseId (ids de la URL)', () => {
  it.each([
    ['1', 1],
    ['42', 42],
    [7, 7],
  ])('%j → %i', (value, expected) => {
    expect(parseId(value)).toBe(expected)
  })

  it.each(['', '0', '-1', '1.5', '1e3', '0x10', ' 1', '1 OR 1=1', '9007199254740993', ['1'], {}, null, undefined])(
    '%j no es un id → null',
    (value) => {
      expect(parseId(value)).toBeNull()
    },
  )
})

describe('validateId', () => {
  it('un entero positivo es válido', () => {
    expect(validateId('topicId', 1)).toEqual([])
  })

  it.each([0, -1, 1.5, '1', null, undefined])('%j → detalle con el campo indicado', (value) => {
    expect(validateId('topicId', value)).toEqual([
      { field: 'topicId', message: 'Debe ser un identificador válido' },
    ])
  })
})

describe('validateAnswerInput (RN-06)', () => {
  const fieldsOf = (input) => validateAnswerInput(input).map((detail) => detail.field)

  it.each([0, 3])('acepta la opción límite %i', (chosenOption) => {
    expect(fieldsOf({ exerciseId: 1, chosenOption })).toEqual([])
  })

  it('señala cada campo inválido', () => {
    expect(fieldsOf({ exerciseId: 0, chosenOption: 0 })).toEqual(['exerciseId'])
    expect(fieldsOf({ exerciseId: 1, chosenOption: 4 })).toEqual(['chosenOption'])
    expect(fieldsOf(undefined)).toEqual(['exerciseId', 'chosenOption'])
  })
})

describe('parseValidId (ids de la URL)', () => {
  it('devuelve el id como número', () => {
    expect(parseValidId('id', '7')).toBe(7)
  })

  it.each(['abc', '0', '-1', '1.5', '', undefined, ['1']])(
    '%j → ValidationError con el nombre del campo',
    (value) => {
      let error
      try {
        parseValidId('studentId', value)
      } catch (err) {
        error = err
      }
      expect(error).toBeInstanceOf(ValidationError)
      expect(error.details.map((detail) => detail.field)).toEqual(['studentId'])
    },
  )
})

describe('isValidPassword (RN-01)', () => {
  const { isValidPassword } = require('../src/utils/validators')
  const { MIN_PASSWORD_LENGTH, MAX_PASSWORD_BYTES } = require('../src/utils/constants')

  it.each([
    ['justo el mínimo', 'x'.repeat(MIN_PASSWORD_LENGTH), true],
    ['uno menos que el mínimo', 'x'.repeat(MIN_PASSWORD_LENGTH - 1), false],
    ['justo el máximo', 'x'.repeat(MAX_PASSWORD_BYTES), true],
    ['uno más que el máximo', 'x'.repeat(MAX_PASSWORD_BYTES + 1), false],
    ['el máximo se mide en bytes (ñ ocupa 2)', 'ñ'.repeat(MAX_PASSWORD_BYTES / 2 + 1), false],
    ['solo espacios', ' '.repeat(MIN_PASSWORD_LENGTH), false],
    ['un número', 12345678, false],
    ['sin valor', undefined, false],
  ])('%s', (_caso, value, expected) => {
    expect(isValidPassword(value)).toBe(expected)
  })
})

describe('isValidStudentName (RN-01: nombre + inicial)', () => {
  const { isValidStudentName } = require('../src/utils/validators')

  it.each(['Carla R.', 'María José Ñ.', "D'Angelo P.", '  Ana Q.  '])('"%s" es válido', (name) => {
    expect(isValidStudentName(name)).toBe(true)
  })

  it.each(['Carla', 'Carla Rojas', 'Carla R', 'R.', '', '<b>Ana</b> Q.', `${'a'.repeat(40)} Q.`, 5, null])(
    '"%s" no es válido',
    (name) => {
      expect(isValidStudentName(name)).toBe(false)
    },
  )
})

describe('normalizeEmail (HU-06)', () => {
  const { normalizeEmail } = require('../src/utils/validators')

  it('quita espacios y pasa a minúsculas', () => {
    expect(normalizeEmail('  Rosa.Vargas@Refuerza.TEST ')).toBe('rosa.vargas@refuerza.test')
  })
})
