import { describe, it, expect } from 'vitest'
import { formatDate, reinforcementLabel, topicProgressText } from '../src/utils/progress.js'
import { buildNoPracticeTopic, buildTopic } from './helpers/courses.js'

describe('utils/progress', () => {
  it('la etiqueta nombra solo los temas que necesitan refuerzo', () => {
    const topics = [
      buildTopic(),
      buildTopic({ topicId: 3, topicName: 'La célula', status: 'ok' }),
      buildNoPracticeTopic(),
    ]
    expect(reinforcementLabel(topics)).toBe('Necesita refuerzo en Fracciones')
  })

  it('usa el estado de la API: 59,5 % se ve como 60 % y aun así necesita refuerzo', () => {
    expect(topicProgressText(buildTopic({ lastAccuracyPercent: 60 }))).toBe(
      'Fracciones: 60 % · Nivel Básico · Necesita refuerzo',
    )
  })

  it('muestra la fecha en hora de Bolivia, no en UTC', () => {
    expect(formatDate('2026-12-11T02:30:00.000Z')).toBe('10/12/2026')
    expect(formatDate('2026-12-11T04:00:00.000Z')).toBe('11/12/2026')
  })
})
