// Unitarias de services/difficulty.service.js (HU-04, RN-07). Función pura: no usa la base.
const {
  MIN_LEVEL,
  MAX_LEVEL,
  STREAK_TO_LEVEL_UP,
  STREAK_TO_LEVEL_DOWN,
} = require('../src/utils/constants')

const MIDDLE_LEVEL = MIN_LEVEL + 1

let adaptDifficulty

// Se carga aquí para que, si falta, falle cada prueba y no el archivo entero.
beforeEach(() => {
  adaptDifficulty = require('../src/services/difficulty.service').adaptDifficulty
})

function stateAt(level, { correctStreak = 0, wrongStreak = 0 } = {}) {
  return { level, correctStreak, wrongStreak }
}

// Aplica varias respuestas seguidas (true = acierto) y devuelve el estado final.
function applyAnswers(level, answers) {
  return answers.reduce((state, esCorrecta) => adaptDifficulty(state, esCorrecta), stateAt(level))
}

function repeat(value, times) {
  return Array.from({ length: times }, () => value)
}

describe('adaptDifficulty: subir de nivel (RN-07)', () => {
  it('un acierto antes del umbral suma a la racha y no cambia el nivel', () => {
    expect(applyAnswers(MIN_LEVEL, repeat(true, STREAK_TO_LEVEL_UP - 1))).toEqual(
      stateAt(MIN_LEVEL, { correctStreak: STREAK_TO_LEVEL_UP - 1 }),
    )
  })

  it('en el umbral sube un solo nivel y las dos rachas vuelven a 0', () => {
    expect(applyAnswers(MIN_LEVEL, repeat(true, STREAK_TO_LEVEL_UP))).toEqual(stateAt(MIDDLE_LEVEL))
  })

  it('después de subir hace falta otra racha completa para volver a subir', () => {
    const casiDosRachas = repeat(true, 2 * STREAK_TO_LEVEL_UP - 1)
    expect(applyAnswers(MIN_LEVEL, casiDosRachas).level).toBe(MIDDLE_LEVEL)
    expect(applyAnswers(MIN_LEVEL, [...casiDosRachas, true])).toEqual(stateAt(MAX_LEVEL))
  })

  it('un error corta la racha de aciertos', () => {
    const answers = [...repeat(true, STREAK_TO_LEVEL_UP - 1), false, true]
    expect(applyAnswers(MIN_LEVEL, answers)).toEqual(stateAt(MIN_LEVEL, { correctStreak: 1 }))
  })

  it('en MAX_LEVEL no sube más', () => {
    expect(applyAnswers(MAX_LEVEL, repeat(true, 2 * STREAK_TO_LEVEL_UP)).level).toBe(MAX_LEVEL)
  })
})

describe('adaptDifficulty: bajar de nivel (RN-07)', () => {
  it('un error antes del umbral suma a la racha y no cambia el nivel', () => {
    expect(applyAnswers(MAX_LEVEL, repeat(false, STREAK_TO_LEVEL_DOWN - 1))).toEqual(
      stateAt(MAX_LEVEL, { wrongStreak: STREAK_TO_LEVEL_DOWN - 1 }),
    )
  })

  it('en el umbral baja un solo nivel y las dos rachas vuelven a 0', () => {
    expect(applyAnswers(MAX_LEVEL, repeat(false, STREAK_TO_LEVEL_DOWN))).toEqual(
      stateAt(MIDDLE_LEVEL),
    )
  })

  it('un acierto corta la racha de errores', () => {
    const answers = [...repeat(false, STREAK_TO_LEVEL_DOWN - 1), true, false]
    expect(applyAnswers(MAX_LEVEL, answers)).toEqual(stateAt(MAX_LEVEL, { wrongStreak: 1 }))
  })

  it('en MIN_LEVEL no baja más', () => {
    expect(applyAnswers(MIN_LEVEL, repeat(false, 2 * STREAK_TO_LEVEL_DOWN)).level).toBe(MIN_LEVEL)
  })
})

it('no modifica el estado que recibe', () => {
  const state = Object.freeze(stateAt(MIN_LEVEL, { correctStreak: STREAK_TO_LEVEL_UP - 1 }))
  expect(adaptDifficulty(state, true)).toEqual(stateAt(MIDDLE_LEVEL))
})
