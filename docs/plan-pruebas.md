# Plan de Pruebas — Refuerza

Proyecto: **Refuerza, una app para que estudiantes de secundaria practiquen y reciban ayuda a su ritmo**
Versión: **0.1** (borrador del Sprint 0)
Fecha: **2026-12-11**

Herramientas: Vue (pantallas), Node.js con Express (servidor), SQLite (base de datos),
Vitest y Supertest (pruebas automáticas) y GitHub Actions (revisión automática).

---

## 1. Objetivo

Con este plan queremos asegurarnos de que la app hace bien lo más importante:

- que el estudiante pueda practicar un tema y sepa al momento si acertó y por qué,
- que el profesor vea qué estudiantes necesitan más ayuda,
- y que nadie vea información que no le corresponde, porque los usuarios son menores de edad.

Lo que queremos lograr:

| # | Qué queremos lograr | Cómo lo revisamos |
|---|---------------------|-------------------|
| 1 | Cada regla de la app tiene al menos una prueba | Las reglas están en `docs/dominio.md` (RN-01 a RN-11) y cada prueba dice qué regla revisa |
| 2 | Cuando la app responde con un error, es el error correcto | Comparamos cada respuesta con lo que dice `docs/api.md` |
| 3 | Los casos en el límite funcionan bien | Por ejemplo: con 60 % de aciertos el estudiante está bien, pero con 59,5 % necesita ayuda. Y si todavía no respondió nada, la app no se rompe |
| 4 | El estudiante no ve la respuesta correcta antes de contestar | Una prueba revisa que la pregunta llegue sin la respuesta |
| 5 | Cada persona ve solo lo suyo | Un estudiante no puede ver las prácticas de otro, y un profesor no puede ver otros cursos |
| 6 | Los mensajes de error no muestran información interna | Una prueba revisa que no aparezcan datos técnicos ni contraseñas |
| 7 | Todas las pruebas pasan antes de juntar cambios | GitHub las corre solas cada vez que subimos código |

## 2. Alcance

### Lo que sí vamos a probar

- **La base de datos:** que se guarde bien la información y que no se acepten datos incorrectos.
- **Las reglas de la app:** por ejemplo, cuántas preguntas tiene una práctica o cuándo un estudiante necesita ayuda.
- **El inicio de sesión:** que cada persona entre con su usuario y vea solo lo que le toca según sea estudiante o profesor.
- **La práctica:** empezar una práctica, recibir una pregunta, responderla y ver si acertó, con la explicación.
- **El panel del profesor:** ver a sus estudiantes y saber quién necesita refuerzo.
- **Las pantallas:** inicio de sesión, temas, práctica, resumen y panel del profesor.
- **La seguridad:** que no se pueda entrar con una sesión falsa ni ver datos de otros.
- **Que sea fácil de usar:** que funcione en un celular, con el teclado y con internet lento.
- **La revisión automática:** que GitHub corra todas las pruebas cada vez que subimos código.

### Lo que no vamos a probar por ahora

- **Que la dificultad cambie según cómo le va al estudiante:** todavía no la construimos; la probaremos en el siguiente sprint.
- **Crear ejercicios, crear cuentas de estudiantes y otras funciones:** están planeadas para más adelante.
- **Muchísimos usuarios al mismo tiempo:** es un proyecto académico, no lo necesitamos.
- **Datos reales de estudiantes:** nunca. Todas las pruebas usan datos inventados para cuidar a los menores.

<!-- Pendiente: 3. Partes de la app que se prueban, y secciones 5 a 13. -->

## 4. Estrategia de pruebas

Probamos de lo más pequeño a lo más grande: primero cada pieza por separado y después todo junto.
Al lado de cada punto indicamos si **ya está hecho** o **cuándo** lo vamos a hacer.

### 4.1 Pruebas de cada pieza por separado (unitarias)

Revisamos funciones sueltas, sin abrir la app completa.

- **Ya está hecho:** las validaciones (por ejemplo, que una respuesta sea una opción válida), el cálculo
  del porcentaje de aciertos, cuándo un estudiante necesita ayuda y las reglas de la base de datos.
- **En el Sprint 1:** la lógica de iniciar sesión, practicar y ver el progreso.

Cada prueba usa una base de datos de prueba que se crea y se borra sola, así ninguna prueba afecta a otra.

### 4.2 Pruebas de las piezas juntas (integración)

Simulamos que alguien usa la app: mandamos un pedido y revisamos que pase por todas las partes
y que la respuesta sea la correcta.

- **Ya está hecho:** que no se pueda entrar sin sesión o con una sesión falsa o vencida, que un estudiante
  no entre a lo del profesor, que los errores se muestren bien y que la app avise si la base de datos no responde.
- **En el Sprint 1:** iniciar sesión, practicar y el panel del profesor, revisando que la pregunta llegue
  sin la respuesta y que nadie vea datos de otros.

### 4.3 Pruebas de las pantallas

En el Sprint 1 revisaremos, por ejemplo:

- que la explicación aparezca solo después de responder,
- que el resumen muestre bien los aciertos y el porcentaje,
- que en el panel del profesor aparezcan primero los estudiantes que necesitan ayuda,
- que cada persona llegue a su pantalla según sea estudiante o profesor.

### 4.4 Primero la prueba, después el código (TDD)

Para las funciones nuevas, primero escribimos la prueba, comprobamos que falla y recién después
escribimos el código. Así sabemos que la prueba de verdad revisa algo.
La primera vez lo haremos con la dificultad que se adapta al estudiante.

### 4.5 Pruebas de seguridad

- Revisar que no se pueda entrar con una sesión falsa o vencida.
- Revisar que nadie pueda ver o cambiar datos de otra persona.
- Revisar que no se pueda meter código dañino en los textos.
- Herramientas automáticas que buscan fallas de seguridad en nuestro código y en los paquetes que usamos.

### 4.6 Prueba de la app completa (propuesta)

Más adelante podríamos agregar una prueba que simule a una persona usando toda la app en el navegador:
el estudiante practica 10 preguntas y después el profesor ve su resultado.

### 4.7 Pruebas que hacemos nosotros a mano

- Después de publicar la app, revisar que funcione y que se pueda iniciar sesión.
- Intentar cosas raras, como saltarse preguntas o responder dos veces.
- Usarla desde un celular, solo con el teclado y con internet lento.

### 4.8 Revisión al final de cada sprint

Al terminar cada sprint revisamos que cada historia de usuario cumpla lo que prometimos en `docs/dominio.md`.

### 4.9 Cómo correr las pruebas

| Qué | Comando |
|-----|---------|
| Pruebas del servidor | `cd backend && npm test` |
| Pruebas de las pantallas | `cd frontend && npm test` |
| Revisar que las pantallas se armen bien | `cd frontend && npm run build` |
| Revisar los paquetes que usamos | `npm audit --audit-level=high` |
