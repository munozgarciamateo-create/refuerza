// HU-04: adaptación de dificultad (RN-07). Funciones puras: no leen ni escriben en la base.
const {
  MIN_LEVEL,
  MAX_LEVEL,
  STREAK_TO_LEVEL_UP,
  STREAK_TO_LEVEL_DOWN,
} = require('../utils/constants')

// Una respuesta alarga su racha y corta la contraria.
function updateStreaks({ correctStreak, wrongStreak }, esCorrecta) {
  return esCorrecta
    ? { correctStreak: correctStreak + 1, wrongStreak: 0 }
    : { correctStreak: 0, wrongStreak: wrongStreak + 1 }
}

function resolveLevel(level, { correctStreak, wrongStreak }) {
  if (correctStreak >= STREAK_TO_LEVEL_UP) return Math.min(level + 1, MAX_LEVEL)
  if (wrongStreak >= STREAK_TO_LEVEL_DOWN) return Math.max(level - 1, MIN_LEVEL)
  return level
}

// Recibe y devuelve { level, correctStreak, wrongStreak }. Las rachas vuelven a 0 solo si cambia el nivel.
function adaptDifficulty(state, esCorrecta) {
  const streaks = updateStreaks(state, esCorrecta)
  const level = resolveLevel(state.level, streaks)
  const cambioDeNivel = level !== state.level
  return cambioDeNivel ? { level, correctStreak: 0, wrongStreak: 0 } : { level, ...streaks }
}

module.exports = { adaptDifficulty }
