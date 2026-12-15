import { describe, it, expect } from 'vitest'
import {
  accuracyPercent,
  groupBySubject,
  levelChangeMessage,
  optionLabel,
} from '../src/utils/practice.js'

describe('utils/practice', () => {
  it('agrupa por materia en el orden Matemáticas, Lectura, Ciencias', () => {
    const topics = [
      { id: 3, subject: 'science', name: 'La célula' },
      { id: 1, subject: 'math', name: 'Fracciones' },
      { id: 4, subject: 'reading', name: 'Idea principal' },
      { id: 2, subject: 'math', name: 'Ecuaciones lineales' },
    ]

    const groups = groupBySubject(topics)

    expect(groups.map((group) => group.label)).toEqual(['Matemáticas', 'Lectura', 'Ciencias'])
    expect(groups[0].topics.map((topic) => topic.id)).toEqual([1, 2])
  })

  it('no incluye materias sin temas', () => {
    const groups = groupBySubject([{ id: 1, subject: 'math', name: 'Fracciones' }])
    expect(groups.map((group) => group.label)).toEqual(['Matemáticas'])
  })

  it('pone la letra de cada opción', () => {
    expect(optionLabel(0, '2/6')).toBe('A) 2/6')
    expect(optionLabel(3, '1/8')).toBe('D) 1/8')
  })

  it('calcula el porcentaje redondeado', () => {
    expect(accuracyPercent(4, 6)).toBe(67)
    expect(accuracyPercent(5, 5)).toBe(100)
    expect(accuracyPercent(0, 5)).toBe(0)
  })

  it('sin respuestas no hay porcentaje', () => {
    expect(accuracyPercent(0, 0)).toBeNull()
  })

  it.each([
    [1, 2, '¡Subiste al nivel Intermedio!'],
    [3, 2, 'Ahora practicarás en el nivel Intermedio para afianzar.'],
    [2, 2, ''],
  ])('aviso de cambio de nivel de %i a %i: "%s" (RN-07)', (previous, current, message) => {
    expect(levelChangeMessage(previous, current)).toBe(message)
  })
})
