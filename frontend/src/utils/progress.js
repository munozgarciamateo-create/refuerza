import {
  DISPLAY_LOCALE,
  DISPLAY_TIME_ZONE,
  LEVEL_LABELS,
  PROGRESS_STATUS,
} from './constants.js'

const STATUS_LABELS = Object.freeze({
  [PROGRESS_STATUS.OK]: 'Va bien',
  [PROGRESS_STATUS.NEEDS_REINFORCEMENT]: 'Necesita refuerzo',
})

const nameList = new Intl.ListFormat('es', { type: 'conjunction' })
const dateFormat = new Intl.DateTimeFormat(DISPLAY_LOCALE, {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: DISPLAY_TIME_ZONE,
})

// Dentro de cada grupo se conserva el orden que manda la API.
export function splitByReinforcement(students) {
  return {
    needingHelp: students.filter((student) => student.needsReinforcement),
    others: students.filter((student) => !student.needsReinforcement),
  }
}

export function reinforcementLabel(topics) {
  const names = topics
    .filter((topic) => topic.status === PROGRESS_STATUS.NEEDS_REINFORCEMENT)
    .map((topic) => topic.topicName)
  return `Necesita refuerzo en ${nameList.format(names)}`
}

export function topicProgressText(topic) {
  if (topic.status === PROGRESS_STATUS.NO_PRACTICE) return `${topic.topicName}: Sin práctica`
  const level = LEVEL_LABELS[topic.lastLevel]
  return `${topic.topicName}: ${topic.lastAccuracyPercent} % · Nivel ${level} · ${STATUS_LABELS[topic.status]}`
}

export function studentCountText(count) {
  return count === 1 ? '1 estudiante' : `${count} estudiantes`
}

export function formatDate(isoDate) {
  return dateFormat.format(new Date(isoDate))
}
