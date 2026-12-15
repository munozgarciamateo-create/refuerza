import {
  EXERCISE_TEXT_MAX_LENGTH,
  EXERCISE_TEXT_MIN_LENGTH,
  EXPLANATION_MAX_LENGTH,
  MESSAGES,
  MIN_LEVEL,
  OPTION_MAX_LENGTH,
  OPTIONS_PER_EXERCISE,
} from './constants.js'

export function emptyExercise() {
  return {
    topicId: null,
    level: MIN_LEVEL,
    statement: '',
    options: Array.from({ length: OPTIONS_PER_EXERCISE }, () => ''),
    correctOption: null,
    explanation: '',
  }
}

// Solo los campos que se envían, sin espacios en los extremos.
export function normalizeExercise({ topicId, level, statement, options, correctOption, explanation }) {
  return {
    topicId,
    level,
    statement: statement.trim(),
    options: options.map((option) => option.trim()),
    correctOption,
    explanation: explanation.trim(),
  }
}

function hasLengthUpTo(text, max) {
  return text.length >= EXERCISE_TEXT_MIN_LENGTH && text.length <= max
}

function optionsProblem(options) {
  if (options.some((option) => option === '')) return MESSAGES.EMPTY_OPTION
  if (options.some((option) => option.length > OPTION_MAX_LENGTH)) return MESSAGES.LONG_OPTION
  const tieneRepetidas = new Set(options).size < options.length
  return tieneRepetidas ? MESSAGES.REPEATED_OPTION : ''
}

// Mensaje de cada campo con problemas (RN-02); sin problemas devuelve {}.
export function findExerciseProblems({ topicId, statement, options, correctOption, explanation }) {
  const problems = {}
  if (topicId === null) problems.topicId = MESSAGES.CHOOSE_TOPIC
  if (!hasLengthUpTo(statement, EXERCISE_TEXT_MAX_LENGTH)) {
    problems.statement = MESSAGES.INVALID_STATEMENT
  }
  const problem = optionsProblem(options)
  if (problem) problems.options = problem
  if (correctOption === null) problems.correctOption = MESSAGES.CHOOSE_CORRECT_OPTION
  if (!hasLengthUpTo(explanation, EXPLANATION_MAX_LENGTH)) {
    problems.explanation = MESSAGES.INVALID_EXPLANATION
  }
  return problems
}
