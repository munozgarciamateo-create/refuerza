import { describe, it, expect } from 'vitest'
import { findExerciseProblems, normalizeExercise } from '../src/utils/exercise.js'
import { buildExercise } from './helpers/exercises.js'

const problemFields = (overrides) => Object.keys(findExerciseProblems(buildExercise(overrides)))

describe('normalizeExercise', () => {
  it('quita los espacios de los extremos y deja solo los campos que se envían', () => {
    const form = buildExercise({ statement: '  Enunciado ficticio ', options: [' a ', 'b', 'c', 'd '] })
    expect(normalizeExercise(form)).toEqual({
      topicId: 1,
      level: 2,
      statement: 'Enunciado ficticio',
      options: ['a', 'b', 'c', 'd'],
      correctOption: 1,
      explanation: 'Se convierte 1/2 en 2/4 y se suma.',
    })
  })
})

describe('findExerciseProblems (RN-02)', () => {
  it.each([
    ['ejercicio correcto', {}],
    ['textos en su mínimo', { statement: 'x'.repeat(10), explanation: 'x'.repeat(10) }],
    ['textos en su máximo', { statement: 'x'.repeat(500), explanation: 'x'.repeat(120) }],
    ['opción en su máximo', { options: ['a', 'b', 'c', 'x'.repeat(100)] }],
    ['la primera opción es la correcta', { correctOption: 0 }],
  ])('%s → sin problemas', (_caso, overrides) => {
    expect(problemFields(overrides)).toEqual([])
  })

  it.each([
    ['sin tema', { topicId: null }, 'topicId'],
    ['enunciado corto', { statement: 'x'.repeat(9) }, 'statement'],
    ['enunciado largo', { statement: 'x'.repeat(501) }, 'statement'],
    ['opción vacía', { options: ['a', 'b', 'c', ''] }, 'options'],
    ['opción larga', { options: ['a', 'b', 'c', 'x'.repeat(101)] }, 'options'],
    ['opciones repetidas', { options: ['a', 'b', 'c', 'a'] }, 'options'],
    ['sin correcta', { correctOption: null }, 'correctOption'],
    ['explicación corta', { explanation: 'x'.repeat(9) }, 'explanation'],
    ['explicación larga', { explanation: 'x'.repeat(121) }, 'explanation'],
  ])('%s → marca solo ese campo', (_caso, overrides, field) => {
    expect(problemFields(overrides)).toEqual([field])
  })
})
