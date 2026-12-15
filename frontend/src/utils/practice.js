import { LEVEL_LABELS, SESSION_STATUS, SUBJECT_LABELS } from './constants.js'

const OPTION_LETTERS = 'ABCD'
const PERCENT = 100

export function groupBySubject(topics) {
  return Object.entries(SUBJECT_LABELS)
    .map(([subject, label]) => ({
      subject,
      label,
      topics: topics.filter((topic) => topic.subject === subject),
    }))
    .filter((group) => group.topics.length > 0)
}

export function optionLetter(index) {
  return OPTION_LETTERS[index]
}

export function optionLabel(index, text) {
  return `${optionLetter(index)}) ${text}`
}

// null = todavía no respondió nada, así que no hay porcentaje.
export function accuracyPercent(correctCount, answeredCount) {
  if (answeredCount === 0) return null
  return Math.round((correctCount / answeredCount) * PERCENT)
}

// Aviso al subir o bajar de nivel (RN-07); '' si el nivel no cambió.
export function levelChangeMessage(previousLevel, currentLevel) {
  const label = LEVEL_LABELS[currentLevel]
  if (currentLevel > previousLevel) return `¡Subiste al nivel ${label}!`
  if (currentLevel < previousLevel) return `Ahora practicarás en el nivel ${label} para afianzar.`
  return ''
}

export function estaTerminada(session) {
  return session.status === SESSION_STATUS.COMPLETED
}
