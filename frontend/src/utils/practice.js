import { SESSION_STATUS, SUBJECT_LABELS } from './constants.js'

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

export function optionLabel(index, text) {
  return `${OPTION_LETTERS[index]}) ${text}`
}

// null = todavía no respondió nada, así que no hay porcentaje.
export function accuracyPercent(correctCount, answeredCount) {
  if (answeredCount === 0) return null
  return Math.round((correctCount / answeredCount) * PERCENT)
}

export function estaTerminada(session) {
  return session.status === SESSION_STATUS.COMPLETED
}
