// Datos de demostración. TODOS FICTICIOS (docs/dominio.md §9, RN-10).
// Las contraseñas son solo para desarrollo local y el despliegue de demostración.

const { MIN_LEVEL, MAX_LEVEL, SUBJECTS } = require('../utils/constants')

const BASIC = MIN_LEVEL
const INTERMEDIATE = MIN_LEVEL + 1
const ADVANCED = MAX_LEVEL

const TEACHER_PASSWORD = 'docente123'
const STUDENT_PASSWORD = 'estudiante123'

const TEACHERS = [
  { displayName: 'Prof. Rosa Vargas', email: 'rosa.vargas@refuerza.test' },
  { displayName: 'Prof. Jorge Paz', email: 'jorge.paz@refuerza.test' },
]

const COURSES = [
  { name: '3ro de Secundaria A', teacherEmail: 'rosa.vargas@refuerza.test' },
  { name: '4to de Secundaria B', teacherEmail: 'jorge.paz@refuerza.test' },
]

const STUDENTS = [
  { displayName: 'Ana Q.', username: 'ana.q', courseName: '3ro de Secundaria A' },
  { displayName: 'Luis M.', username: 'luis.m', courseName: '3ro de Secundaria A' },
  { displayName: 'Sofía C.', username: 'sofia.c', courseName: '4to de Secundaria B' },
]

const FRACTIONS_EXERCISES = [
  // Nivel básico
  {
    level: BASIC,
    statement: '¿Qué fracción representa 3 partes de una pizza cortada en 8 partes iguales?',
    options: ['8/3', '3/8', '3/5', '5/8'],
    correctOption: 1,
    explanation:
      'El denominador indica en cuántas partes iguales se divide el entero (8) y el numerador cuántas partes se toman (3): 3/8.',
  },
  {
    level: BASIC,
    statement: '¿Cuál de estas fracciones es equivalente a 1/2?',
    options: ['2/3', '1/4', '2/1', '3/6'],
    correctOption: 3,
    explanation:
      'Si se multiplican numerador y denominador de 1/2 por 3 se obtiene 3/6, que representa la misma cantidad.',
  },
  {
    level: BASIC,
    statement: 'En la fracción 5/7, ¿cuál es el numerador?',
    options: ['5', '7', '12', '2'],
    correctOption: 0,
    explanation: 'El numerador es el número de arriba e indica cuántas partes se toman. En 5/7 es 5.',
  },
  {
    level: BASIC,
    statement: '¿Cuánto es 2/5 + 1/5?',
    options: ['3/10', '3/5', '2/25', '1/5'],
    correctOption: 1,
    explanation:
      'Con el mismo denominador se suman los numeradores y se conserva el denominador: 2 + 1 = 3, así que el resultado es 3/5.',
  },
  {
    level: BASIC,
    statement: '¿Cuál de estas fracciones es la mayor: 1/3, 1/5, 1/4 o 1/2?',
    options: ['1/3', '1/5', '1/4', '1/2'],
    correctOption: 3,
    explanation:
      'Con el mismo numerador, es mayor la fracción de menor denominador: si el entero se divide en menos partes, cada parte es más grande. La mayor es 1/2.',
  },
  // Nivel intermedio
  {
    level: INTERMEDIATE,
    statement: '¿Cuánto es 1/2 + 1/3?',
    options: ['2/5', '1/6', '5/6', '2/6'],
    correctOption: 2,
    explanation:
      'Se busca un denominador común, 6: 1/2 = 3/6 y 1/3 = 2/6. Luego 3/6 + 2/6 = 5/6. No se suman los denominadores.',
  },
  {
    level: INTERMEDIATE,
    statement: 'Simplifica 12/18 hasta su mínima expresión.',
    options: ['6/9', '2/3', '4/6', '3/2'],
    correctOption: 1,
    explanation:
      'El máximo común divisor de 12 y 18 es 6: 12 ÷ 6 = 2 y 18 ÷ 6 = 3. La mínima expresión es 2/3 (6/9 y 4/6 aún se pueden simplificar).',
  },
  {
    level: INTERMEDIATE,
    statement: '¿Cuánto es 3/4 − 1/6?',
    options: ['7/12', '1/12', '2/10', '11/12'],
    correctOption: 0,
    explanation: 'Denominador común 12: 3/4 = 9/12 y 1/6 = 2/12. Entonces 9/12 − 2/12 = 7/12.',
  },
  {
    level: INTERMEDIATE,
    statement: '¿Cuánto es 2/3 × 3/5?',
    options: ['5/8', '10/9', '1/5', '2/5'],
    correctOption: 3,
    explanation:
      'Se multiplican numeradores entre sí y denominadores entre sí: (2 × 3)/(3 × 5) = 6/15, que simplificado es 2/5.',
  },
  {
    level: INTERMEDIATE,
    statement: 'Convierte la fracción 7/4 a número mixto.',
    options: ['1 4/7', '3 1/4', '1 3/4', '7 1/4'],
    correctOption: 2,
    explanation: '7 ÷ 4 = 1 con residuo 3: hay 1 entero completo y sobran 3 cuartos, es decir 1 3/4.',
  },
  // Nivel avanzado
  {
    level: ADVANCED,
    statement: '¿Cuánto es (2/3) ÷ (4/9)?',
    options: ['8/27', '3/2', '1/6', '9/8'],
    correctOption: 1,
    explanation:
      'Dividir es multiplicar por el inverso de la segunda fracción: 2/3 × 9/4 = 18/12, que simplificado es 3/2.',
  },
  {
    level: ADVANCED,
    statement:
      'Un estudiante leyó 2/5 de un libro el lunes y 1/3 el martes. ¿Qué fracción del libro le falta leer?',
    options: ['11/15', '3/8', '1/15', '4/15'],
    correctOption: 3,
    explanation:
      'Leyó 2/5 + 1/3 = 6/15 + 5/15 = 11/15 del libro. Le falta 1 − 11/15 = 15/15 − 11/15 = 4/15.',
  },
  {
    level: ADVANCED,
    statement: '¿Cuánto es 1 1/2 + 2 2/3?',
    options: ['4 1/6', '3 3/5', '3 1/6', '4 5/6'],
    correctOption: 0,
    explanation:
      'Se pasan a fracciones: 1 1/2 = 3/2 y 2 2/3 = 8/3. Luego 9/6 + 16/6 = 25/6, que son 4 enteros y 1/6.',
  },
  {
    level: ADVANCED,
    statement: '¿Cuánto es 3/4 de 2/3 de 48?',
    options: ['32', '36', '24', '18'],
    correctOption: 2,
    explanation:
      'De dentro hacia fuera: 2/3 de 48 = 32 y 3/4 de 32 = 24. También: 3/4 × 2/3 = 1/2, y la mitad de 48 es 24.',
  },
  {
    level: ADVANCED,
    statement: 'Ordena de menor a mayor las fracciones 3/5, 2/3 y 5/8.',
    options: ['3/5 < 2/3 < 5/8', '3/5 < 5/8 < 2/3', '5/8 < 3/5 < 2/3', '2/3 < 5/8 < 3/5'],
    correctOption: 1,
    explanation:
      'Con denominador común 120: 3/5 = 72/120, 5/8 = 75/120 y 2/3 = 80/120. Por eso 3/5 < 5/8 < 2/3.',
  },
]

const LINEAR_EQUATIONS_EXERCISES = [
  // Nivel básico
  {
    level: BASIC,
    statement: 'Resuelve: x + 7 = 12',
    options: ['x = 5', 'x = 19', 'x = -5', 'x = 7'],
    correctOption: 0,
    explanation: 'Se resta 7 a ambos lados para dejar sola la x: x = 12 − 7 = 5.',
  },
  {
    level: BASIC,
    statement: 'Resuelve: x − 4 = 9',
    options: ['x = 5', 'x = 13', 'x = -13', 'x = 36'],
    correctOption: 1,
    explanation: 'Se suma 4 a ambos lados: x = 9 + 4 = 13.',
  },
  {
    level: BASIC,
    statement: 'Resuelve: 5x = 35',
    options: ['x = 30', 'x = 40', 'x = 7', 'x = 175'],
    correctOption: 2,
    explanation: '5x significa 5 por x. Se dividen ambos lados entre 5: x = 35 ÷ 5 = 7.',
  },
  {
    level: BASIC,
    statement: 'Resuelve: x / 3 = 6',
    options: ['x = 2', 'x = 9', 'x = 3', 'x = 18'],
    correctOption: 3,
    explanation: 'La operación inversa de dividir es multiplicar: x = 6 × 3 = 18.',
  },
  {
    level: BASIC,
    statement: '¿Qué valor de x cumple 10 = x + 2?',
    options: ['x = 12', 'x = 8', 'x = 5', 'x = 20'],
    correctOption: 1,
    explanation:
      'Se resta 2 a ambos lados: 10 − 2 = x, así que x = 8. Que la x esté a la derecha no cambia el procedimiento.',
  },
  // Nivel intermedio
  {
    level: INTERMEDIATE,
    statement: 'Resuelve: 3x − 4 = 11',
    options: ['x = 5', 'x = 7/3', 'x = 15', 'x = 3'],
    correctOption: 0,
    explanation: 'Primero se suma 4: 3x = 15. Después se divide entre 3: x = 5.',
  },
  {
    level: INTERMEDIATE,
    statement: 'Resuelve: 2x + 9 = 3',
    options: ['x = 6', 'x = 3', 'x = -3', 'x = -6'],
    correctOption: 2,
    explanation: 'Se resta 9: 2x = 3 − 9 = −6. Se divide entre 2: x = −3.',
  },
  {
    level: INTERMEDIATE,
    statement: 'Resuelve: 4x + 1 = 2x + 11',
    options: ['x = 2', 'x = 6', 'x = 10', 'x = 5'],
    correctOption: 3,
    explanation:
      'Se agrupan las x en un lado y los números en el otro: 4x − 2x = 11 − 1, es decir 2x = 10, y x = 5.',
  },
  {
    level: INTERMEDIATE,
    statement: 'Resuelve: x / 2 + 3 = 7',
    options: ['x = 2', 'x = 8', 'x = 20', 'x = 4'],
    correctOption: 1,
    explanation: 'Se resta 3: x / 2 = 4. Se multiplica por 2: x = 8.',
  },
  {
    level: INTERMEDIATE,
    statement: 'El doble de un número, menos 5, es igual a 17. ¿Cuál es el número?',
    options: ['6', '12', '24', '11'],
    correctOption: 3,
    explanation: 'Se plantea 2x − 5 = 17. Se suma 5: 2x = 22. Se divide entre 2: x = 11.',
  },
  // Nivel avanzado
  {
    level: ADVANCED,
    statement: 'Resuelve: 2(x − 3) = x + 4',
    options: ['x = 1', 'x = 7', 'x = 10', 'x = -2'],
    correctOption: 2,
    explanation:
      'Se distribuye: 2x − 6 = x + 4. Se resta x y se suma 6 en ambos lados: x = 10.',
  },
  {
    level: ADVANCED,
    statement: 'Resuelve: 3(x + 2) − 2(x − 1) = 12',
    options: ['x = 4', 'x = 8', 'x = 2', 'x = 20'],
    correctOption: 0,
    explanation:
      'Se distribuye: 3x + 6 − 2x + 2 = 12 (ojo: −2 × −1 = +2). Se reduce: x + 8 = 12, así que x = 4.',
  },
  {
    level: ADVANCED,
    statement: 'Resuelve: x/3 + x/6 = 5',
    options: ['x = 30', 'x = 10', 'x = 15', 'x = 5/2'],
    correctOption: 1,
    explanation:
      'Se multiplica todo por 6, el mínimo común múltiplo: 2x + x = 30. Entonces 3x = 30 y x = 10.',
  },
  {
    level: ADVANCED,
    statement: 'La suma de tres números enteros consecutivos es 48. ¿Cuál es el menor de ellos?',
    options: ['16', '14', '15', '17'],
    correctOption: 2,
    explanation:
      'Se plantea x + (x + 1) + (x + 2) = 48, es decir 3x + 3 = 48. Entonces 3x = 45 y x = 15 (los números son 15, 16 y 17).',
  },
  {
    level: ADVANCED,
    statement: 'Resuelve: 5 − 2(3 − x) = 4x − 7',
    options: ['x = -3', 'x = 1', 'x = 2', 'x = 3'],
    correctOption: 3,
    explanation:
      'Se distribuye: 5 − 6 + 2x = 4x − 7, es decir 2x − 1 = 4x − 7. Se agrupa: −1 + 7 = 4x − 2x, entonces 6 = 2x y x = 3.',
  },
]

const TOPICS = [
  {
    subject: SUBJECTS.MATH,
    name: 'Fracciones',
    authorEmail: 'rosa.vargas@refuerza.test',
    exercises: FRACTIONS_EXERCISES,
  },
  {
    subject: SUBJECTS.MATH,
    name: 'Ecuaciones lineales',
    authorEmail: 'jorge.paz@refuerza.test',
    exercises: LINEAR_EQUATIONS_EXERCISES,
  },
]

module.exports = {
  TEACHER_PASSWORD,
  STUDENT_PASSWORD,
  TEACHERS,
  COURSES,
  STUDENTS,
  TOPICS,
}
