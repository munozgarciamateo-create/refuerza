# Revisión de código con IA — PR #41 (HU-05, ejercicios del docente)

- **Fecha:** 2026-12-15
- **Qué se revisó:** `git diff 30db865 f70a6eb` (34 archivos) y el código vecino que usa.
- **Quién:** Claude Code, como revisor senior. El equipo aprobó el plan con los hallazgos y las decisiones antes de corregir.
- **Qué se buscó:** errores, seguridad (OWASP API Top 10), datos de menores, mantenibilidad y pruebas que falten.
- **Ojo:** Claude Code también ayudó a escribir este código, así que no es una revisión independiente. No reemplaza la del equipo.

Los números de línea son los del commit `f70a6eb`, antes de corregir.

## Hallazgos

| # | Hallazgo | Archivo y línea | Gravedad | Decisión | Por qué | Qué lo resuelve |
|---|---|---|---|---|---|---|
| 1 | Después de guardar, el botón se activa otra vez antes de que cambie la pantalla. Con internet lento, un segundo clic crea un ejercicio repetido | `frontend/src/views/ExerciseFormView.vue:64-74` | Media | **Corregir** | La prueba nueva lo demostró: salían 2 envíos en vez de 1 | `ExerciseFormView.test.js`: "después de guardar no se puede reenviar mientras cambia la pantalla" y "después de un error se puede volver a intentar" |
| 2 | El formulario no avisa que no se escriban datos de estudiantes. Son textos libres que, al publicarse, ven todos los cursos | `frontend/src/views/ExerciseFormView.vue:175-180` | Media | **Corregir** | Protección de menores (RN-10). Un programa no puede detectar bien un nombre dentro de un texto, pero sí avisar a tiempo | `ExerciseFormView.test.js`: "avisa que no se escriban datos de estudiantes (RN-10)" |
| 3 | Al publicar, archivar o cancelar desaparece el botón que se usó y el foco se pierde. Quien usa teclado o lector de pantalla tiene que empezar desde arriba | `frontend/src/components/ExerciseCard.vue:58-71` y `:121`, `frontend/src/views/ExercisesView.vue:39-44` | Baja | **Corregir** | La app debe poder usarse con teclado (RNF-04) | `ExercisesView.test.js`: las 3 pruebas de "el foco no se pierde con el teclado (RNF-04)" |
| 4 | Lo que publica un docente llega a todos los cursos sin que otra persona lo revise | `backend/src/services/exercise.service.js:93` | Media | Aceptado como riesgo | Los temas son compartidos y HU-05 lo pide así. La pantalla lo avisa antes de publicar y ya está en `docs/security-plan.md` | No aplica |
| 5 | No hay un máximo de ejercicios por docente, y la lista los trae todos de una vez (OWASP API4) | `backend/src/routes/exercise.routes.js:11-12`, `backend/src/models/exercise.model.js:71` | Baja | Aceptado como riesgo | Solo entran docentes, que hoy se crean con la semilla, y cada envío mide 5 KB como máximo. Hay que resolverlo antes de usarla en un colegio real | No aplica |
| 6 | Si el docente pulsa "Volver" mientras se guarda, puede ver la lista sin el ejercicio nuevo; y si el guardado falla, no se entera | `frontend/src/views/ExerciseFormView.vue:60-74` | Baja | Aceptado como riesgo | Tiene que salir justo en ese momento. Bloquear "Volver" dejaría atrapado a quien tiene mala señal | No aplica |
| 7 | `${EXERCISE_COLUMNS}` dentro de las consultas parece una inyección SQL | `backend/src/models/exercise.model.js:66`, `:74`, `:88`, `:110` y `:129` | Ninguna | Falso positivo | Es una lista fija de columnas escrita en el código (línea 48). Los datos del usuario siempre van con `?` | `security.test.js`, SE-03 |
| 8 | Responder 404 si el ejercicio no existe y 403 si es de otro docente deja saber qué números existen | `backend/src/services/exercise.service.js:19-25` | Ninguna | Falso positivo | Es lo que dicen RN-09 y `docs/api.md`. Solo lo ve un docente y no muestra nada del ejercicio | `security.test.js`, R-08 |

**En resumen:** 8 puntos: 3 corregidos, 3 aceptados como riesgo y 2 falsos positivos. No encontramos nada grave ni nada que corregir en el servidor.

## Lo que está bien

- **Permisos:** todas las rutas piden sesión y rol docente, y el autor se comprueba en la base con una sola función, `findOwnedExercise`.
- **Datos que llegan:** hay una lista de campos permitidos. Nadie puede enviar su propio `status`, `createdBy` o `id`.
- **Respuesta correcta:** solo sale por rutas de docente. La consulta del estudiante ni siquiera la lee.
- **Estados:** editar, publicar y archivar revisan el estado y guardan dentro de la misma transacción.
- **Tamaño:** los textos en su largo máximo caben en el límite de 5 KB, también con caracteres de 3 bytes.
- **Textos con código:** se muestran siempre como texto, sin `v-html`.
- **Pruebas del servidor:** cubren los casos 400, 401, 403, 404 y 409, y comprueban que un rechazo no cambia la base. Las pruebas que
  faltaban eran de pantallas: las de los hallazgos 1, 2 y 3.

## Fuera del PR #41

`frontend/src/components/ResetPassword.vue` (HU-09) también pierde el foco al cancelar. No lo cambiamos aquí porque no es parte de este PR.
