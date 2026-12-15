# Contrato de la API — Refuerza

Base URL: `http://localhost:3001/api` · Formato: JSON · Fechas ISO 8601 (UTC en la API;
la interfaz muestra `America/La_Paz`). Reglas de negocio (RN-xx) en `docs/dominio.md`.

> Este contrato manda. Si el código y este archivo no coinciden, se corrige el código
> o se actualiza este archivo **en el mismo commit**, nunca se deja la diferencia.
> Las rutas marcadas **Sprint 2** no se implementan en el Sprint 1.

## Convenciones

### Despliegue
En producción (variable `FRONTEND_DIST`) el mismo servidor sirve el frontend: todo `GET` fuera de
`/api` devuelve la SPA (`index.html` o sus archivos estáticos). Las rutas bajo `/api` no cambian:
una ruta `/api/...` inexistente sigue respondiendo `404 { "error": "Ruta no encontrada" }`.

### Autenticación
Todas las rutas, salvo `/health` y `/auth/login`, requieren:
```
Authorization: Bearer <jwt>
```
El JWT contiene `{ sub: <userId>, role }`. No incluye nombre, curso ni ningún otro dato del
estudiante.

### Formato de error (único para toda la API)
```json
{ "error": "Mensaje legible en español", "details": [ { "field": "chosenOption", "message": "Debe estar entre 0 y 3" } ] }
```
`details` es opcional (solo en errores de validación). **Nunca** se devuelve stack trace,
SQL ni mensajes internos de SQLite.

Mensajes comunes (middleware):
| Código | `error` |
|---|---|
| 400 | `"JSON inválido"` (cuerpo mal formado) · `"Petición inválida"` (otro error del cuerpo) |
| 401 | `"Token no proporcionado"` (sin `Authorization: Bearer …`) · `"Token inválido o expirado"` (firma manipulada, otro secreto, `alg` distinto de HS256, expirado o payload sin `sub`/`role` válidos) |
| 403 | `"No tienes permiso para esta acción"` |
| 404 | `"Ruta no encontrada"` (no se refleja la URL pedida) |
| 413 | `"El cuerpo de la petición es demasiado grande"` (cuerpo JSON de más de 5 KB, `MAX_JSON_BODY_BYTES`) |
| 415 | `"Tipo de contenido no soportado"` (charset o codificación del cuerpo no soportados) |
| 500 | `"Error interno del servidor"` |

### Códigos de estado
| Código | Cuándo |
|---|---|
| 200 | Lectura o cambio de estado correcto |
| 201 | Recurso creado |
| 400 | Validación fallida (formato, rango, campos faltantes, RN-02) |
| 401 | Sin token, token inválido, manipulado o expirado; credenciales incorrectas |
| 403 | Autenticado pero sin permiso: rol incorrecto o recurso ajeno (RN-09) |
| 404 | Recurso inexistente o ruta no encontrada |
| 409 | Conflicto de negocio: username duplicado, transición de estado inválida, sesión ya activa, pregunta ya respondida, tema sin ejercicios suficientes (solo con los campos extra permitidos: hoy `sessionId`) |
| 413 | Cuerpo de la petición demasiado grande (más de 5 KB) |
| 415 | Charset o codificación del cuerpo no soportados |
| 429 | Demasiados intentos de login (R-07) o demasiados reinicios de contraseña (R-14): `"Demasiados intentos. Espera unos minutos."` |
| 500 | Error inesperado (mensaje genérico) |

La API responde en **camelCase**; la base de datos usa **snake_case**. La conversión se hace
en `models/`, nunca en `controllers/`.

### Objetos de respuesta

`User` (nunca incluye `passwordHash`):
```json
{ "id": 3, "role": "student", "displayName": "Ana Q.", "username": "ana.q", "courseId": 1 }
```
Para `teacher`: `{ "id": 1, "role": "teacher", "displayName": "Prof. Rosa Vargas", "email": "rosa.vargas@refuerza.test" }`.

`Question` (lo que ve el estudiante **antes** de responder; sin `correctOption` ni `explanation`):
```json
{ "exerciseId": 17, "topicId": 1, "level": 2, "statement": "¿Cuánto es 1/2 + 1/4?",
  "options": ["2/6", "3/4", "1/8", "2/4"], "number": 4, "total": 6 }
```
`total` es el de la sesión (ver `Session`): en un tema con 5 ejercicios, la última es la "Pregunta 5 de 5".
`level` es el del ejercicio; puede ser distinto de `currentLevel` si se agotó ese nivel (RN-05).
La interfaz muestra `currentLevel`, el nivel del estudiante.

`Session`:
```json
{ "id": 9, "studentId": 3, "topicId": 1, "topicName": "Fracciones", "status": "in_progress",
  "currentLevel": 2, "answeredCount": 3, "correctCount": 2, "total": 6,
  "finalLevel": null, "needsReinforcement": null,
  "startedAt": "2026-12-10T15:00:00.000Z", "completedAt": null }
```
`total`: preguntas que el estudiante va a responder en esta sesión. Se fija al crearla: el mínimo entre
`PRACTICE_SESSION_SIZE` (6) y los ejercicios publicados del tema.

`Exercise` (solo para `teacher`):
```json
{ "id": 17, "topicId": 1, "level": 2, "statement": "¿Cuánto es 1/2 + 1/4?",
  "options": ["2/6", "3/4", "1/8", "2/4"], "correctOption": 1,
  "explanation": "Se convierte 1/2 en 2/4 y se suma: 2/4 + 1/4 = 3/4.",
  "status": "published", "createdBy": 1 }
```

---

## Salud

### `GET /health` — público
`200` → `{ "status": "ok", "db": "ok", "timestamp": "..." }`
`503` → `{ "status": "error", "db": "unreachable" }` si SQLite no responde (se verifica con una consulta real).

## Autenticación

### `POST /auth/login` — público
```json
{ "login": "ana.q", "password": "<SEED_STUDENT_PASSWORD>" }
```
`login` es el email (docente) o el `username` (estudiante); se compara sin distinguir mayúsculas.
`200` → `{ "token": "<jwt>", "user": { ...User } }` (token HS256 con solo `{ sub, role }`, dura `JWT_EXPIRES_IN`).

| Error | Código | `error` |
|---|---|---|
| `login` o `password` faltante, vacío o que no es texto | 400 | `"Datos inválidos"` + `details` (`field`: `login` / `password`) |
| Usuario inexistente o contraseña incorrecta | 401 | `"Credenciales inválidas"` (mismo mensaje y tiempo parecido en ambos casos) |
| Demasiados intentos fallidos (R-07) | 429 | `"Demasiados intentos. Espera unos minutos."` |

**Límite de intentos (R-07):** solo cuentan los intentos fallidos (los correctos no), en una ventana
de 15 minutos: como máximo 5 por cuenta desde una misma IP (`MAX_FAILED_LOGINS_PER_ACCOUNT`) y 50 por
IP sumando todas las cuentas (`MAX_FAILED_LOGINS_PER_IP`). Al superarlo, incluso la contraseña correcta
recibe 429 hasta que pase la ventana. Las respuestas traen las cabeceras estándar `RateLimit`
(borrador IETF draft-8) y no las antiguas `X-RateLimit-*`. La IP se toma según `TRUST_PROXY_HOPS` (ver `docs/operaciones.md`).

No existe `POST /auth/register` (RN-01).

### `GET /auth/me` — autenticado (`teacher` o `student`)
`200` → `{ "user": { ...User } }` (los datos se leen de la base, no del token).
`401` → `"Token no proporcionado"` · `"Token inválido o expirado"` (también si el usuario ya no existe).

## Temas

### `GET /topics` — autenticado
Solo temas con al menos `MIN_PUBLISHED_TO_PRACTICE` ejercicios publicados.
`200` →
```json
{ "topics": [ { "id": 1, "subject": "math", "name": "Fracciones", "publishedCount": 15 } ] }
```

## Práctica (student) — Sprint 1

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| POST | `/practice-sessions` | student | Inicia sesión de práctica (RN-04) |
| GET | `/practice-sessions/:id` | dueño (un `teacher` recibe 403; usa `/courses/:id/students/:studentId/practice-sessions`) | Estado/resumen de la sesión |
| GET | `/practice-sessions/:id/next` | dueño | Pregunta actual o siguiente (RN-05) |
| POST | `/practice-sessions/:id/answers` | dueño | Responde la pregunta pendiente (RN-06, RN-07, RN-08) |
| GET | `/practice-sessions/mine` | student | Mis sesiones (`?topicId=` opcional) |

Errores comunes de las rutas con `:id`, en este orden de revisión:

| Error | Código | `error` |
|---|---|---|
| Rol `teacher` | 403 | `"No tienes permiso para esta acción"` |
| `:id` no es un entero positivo | 400 | `"Datos inválidos"` + `details` (`field`: `id`) |
| Sesión inexistente | 404 | `"Práctica no encontrada"` |
| Sesión de otro estudiante (RN-09) | 403 | `"No tienes permiso para esta acción"` |

### `POST /practice-sessions`
```json
{ "topicId": 1 }
```
`201` → `{ "session": { ...Session, "status": "in_progress" } }`

| Error | Código | Ejemplo de `error` |
|---|---|---|
| `topicId` faltante o inválido | 400 | `"Datos inválidos"` + `details` |
| Tema inexistente | 404 | `"Tema no encontrado"` |
| Tema con menos de 5 ejercicios publicados | 409 | `"Este tema todavía no tiene ejercicios suficientes"` |
| Ya hay una sesión en curso del tema | 409 | `"Ya tienes una práctica en curso de este tema"` + `"sessionId"` en el cuerpo |
| Rol `teacher` | 403 | `"No tienes permiso para esta acción"` |

### `GET /practice-sessions/:id/next`
`200` → `{ "question": { ...Question } }`
Si ya había una pregunta pendiente, devuelve **la misma**.
Errores: los comunes · `409` `"Esta práctica ya terminó"` si la sesión está `completed`, o si ya no quedan
ejercicios publicados sin usar (en ese caso la sesión se completa en ese momento, RN-08).

### `POST /practice-sessions/:id/answers`
```json
{ "exerciseId": 17, "chosenOption": 1 }
```
`200` →
```json
{ "isCorrect": true, "correctOption": 1,
  "explanation": "Se convierte 1/2 en 2/4 y se suma: 2/4 + 1/4 = 3/4.",
  "session": { ...Session } }
```
`session.currentLevel` ya trae el nivel adaptado (RN-07): sube uno tras 3 aciertos seguidos y baja uno tras 2
errores seguidos, siempre entre 1 y 3. La siguiente pregunta se elige con ese nivel. Las rachas son internas y no
se devuelven. La última respuesta también puede cambiar el nivel, y `finalLevel` es el que queda después de ella.

La sesión termina al llegar a `total` respuestas, o antes si ya no quedan ejercicios publicados sin usar.
Entonces `session.status` es `completed` y trae `finalLevel` y `needsReinforcement`.

Además de los errores comunes:

| Error | Código | `error` |
|---|---|---|
| `exerciseId` inválido, o `chosenOption` fuera de 0..3 o faltante | 400 | `"Datos inválidos"` + `details` |
| Ejercicio inexistente | 404 | `"Ejercicio no encontrado"` |
| `exerciseId` no es la pregunta pendiente o ya fue respondida (también en un doble envío simultáneo) | 409 | `"Esa no es tu pregunta actual o ya la respondiste"` |
| Sesión `completed` | 409 | `"Esta práctica ya terminó"` |

### `GET /practice-sessions/mine`
`200` → `{ "sessions": [ ...Session ] }` ordenadas de la más reciente a la más antigua.
`400` si `?topicId=` no es un entero positivo.

## Panel del docente — Sprint 1

Solo `teacher`, y solo sobre **sus** cursos (RN-09). De cada estudiante se devuelve únicamente `id` y
`displayName` (RN-10): nunca `username`, curso ni contraseña. Para crear cuentas y reiniciar contraseñas, ver
§Estudiantes.

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/courses/mine` | Mis cursos |
| GET | `/courses/:id/progress` | Estudiantes del curso con su resumen por tema (`?topicId=` opcional) |
| GET | `/courses/:id/students/:studentId/practice-sessions` | Prácticas de un estudiante del curso |
| GET | `/courses/:id/students/:studentId/observations` | Mis observaciones privadas sobre el estudiante (HU-08) |
| POST | `/courses/:id/students/:studentId/observations` | Escribe una observación privada (HU-08) |

Errores, en este orden de revisión:

| Error | Código | `error` |
|---|---|---|
| Rol `student` | 403 | `"No tienes permiso para esta acción"` |
| `:id`, `:studentId` o `?topicId=` no es un entero positivo | 400 | `"Datos inválidos"` + `details` (`field`: `id` / `studentId` / `topicId`) |
| Curso inexistente | 404 | `"Curso no encontrado"` |
| Curso de otro docente (RN-09) | 403 | `"No tienes permiso para esta acción"` |
| Tema inexistente | 404 | `"Tema no encontrado"` |
| `:studentId` no existe o no es un estudiante | 404 | `"Estudiante no encontrado"` |
| El estudiante no es de ese curso (RN-09) | 403 | `"No tienes permiso para esta acción"` |
| `text` faltante, vacío, que no es texto o de más de 500 caracteres (solo `POST …/observations`) | 400 | `"Datos inválidos"` + `details` (`field`: `text`) |

### `GET /courses/mine`
`200` → `{ "courses": [ { "id": 1, "name": "3ro de Secundaria A", "studentCount": 2 } ] }`

### `GET /courses/:id/progress`
`200` →
```json
{ "courseId": 1, "students": [
  { "id": 3, "displayName": "Ana Q.", "needsReinforcement": true, "topics": [
    { "topicId": 1, "topicName": "Fracciones", "status": "needs_reinforcement",
      "lastAccuracyPercent": 33, "lastLevel": 1, "completedSessions": 2,
      "lastPracticeAt": "2026-12-10T15:20:00.000Z" },
    { "topicId": 2, "topicName": "Ecuaciones lineales", "status": "no_practice",
      "lastAccuracyPercent": null, "lastLevel": null, "completedSessions": 0, "lastPracticeAt": null }
  ] }
] }
```
- `status`: `ok` | `needs_reinforcement` | `no_practice`. El estado, el porcentaje y el nivel son los de la
  **última práctica completada** del tema, no un promedio.
- `needsReinforcement` del estudiante es `true` si al menos uno de los temas devueltos está en `needs_reinforcement`
  (con `?topicId=` se mira solo ese tema).
- `completedSessions` no cuenta las prácticas en curso ni las que se cerraron sin ninguna respuesta.
- Temas: los de `GET /topics` y, además, los que el estudiante ya practicó aunque hoy no se puedan practicar.
  Con `?topicId=`, solo ese.
- Orden: primero los estudiantes con `needsReinforcement`, luego por nombre.

### `GET /courses/:id/students/:studentId/practice-sessions`
`200` → prácticas de la más reciente a la más antigua, también las que están en curso. Sin preguntas ni respuestas.
```json
{ "student": { "id": 3, "displayName": "Ana Q." }, "sessions": [
  { "id": 9, "topicId": 1, "topicName": "Fracciones", "status": "completed",
    "answeredCount": 6, "correctCount": 2, "total": 6, "accuracyPercent": 33,
    "finalLevel": 1, "needsReinforcement": true,
    "startedAt": "2026-12-10T15:00:00.000Z", "completedAt": "2026-12-10T15:20:00.000Z" }
] }
```
`accuracyPercent` es `null` si todavía no respondió nada; `finalLevel` y `needsReinforcement` son `null` si está en curso.

### `GET /courses/:id/students/:studentId/observations`
`200` → de la más reciente a la más antigua; lista vacía si no hay.
```json
{ "observations": [
  { "id": 7, "text": "Participa más cuando trabaja en grupo.", "createdAt": "2026-12-11T15:00:00.000Z" }
] }
```
Solo salen las que escribió el docente del token. Un estudiante no puede leerlas (403).

### `POST /courses/:id/students/:studentId/observations`
```json
{ "text": "Participa más cuando trabaja en grupo." }
```
`201` → `{ "observation": { "id": 7, "text": "...", "createdAt": "..." } }`

- `text`: de 1 a 500 caracteres (`OBSERVATION_MAX_LENGTH`), sin contar los espacios de los extremos, que no se guardan.
- Se guarda cifrado con AES-256-GCM (R-13). El texto cifrado, el IV y la etiqueta **nunca** salen por la API.
- No se pueden editar ni borrar (RN-11).
- Si un registro no se puede descifrar (clave cambiada o dato alterado), `GET` responde `500` con el mensaje genérico.

## Ejercicios (teacher) — Sprint 2

Solo `teacher`, y solo sobre los ejercicios que **él creó** (RN-09). Todas las respuestas con un ejercicio traen el
objeto `Exercise`, con `correctOption` y `explanation`: un estudiante nunca entra a estas rutas (403).

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/exercises?topicId=&status=` | Mis ejercicios, del más reciente al más antiguo (filtros opcionales) |
| GET | `/exercises/topics` | Todos los temas, también los que aún no se pueden practicar |
| GET | `/exercises/:id` | Un ejercicio mío |
| POST | `/exercises` | Crea en `draft` (RN-02) |
| PATCH | `/exercises/:id` | Edita (solo `draft`, RN-03) |
| PATCH | `/exercises/:id/publish` | `draft → published`; vuelve a validar RN-02. Sin cuerpo |
| PATCH | `/exercises/:id/archive` | `published → archived`. Sin cuerpo |

Errores, en este orden de revisión:

| Error | Código | `error` |
|---|---|---|
| Rol `student` | 403 | `"No tienes permiso para esta acción"` |
| `:id` o `?topicId=` no es un entero positivo, o `?status=` no es `draft`, `published` o `archived` | 400 | `"Datos inválidos"` + `details` (`field`: `id` / `topicId` / `status`) |
| Ejercicio inexistente | 404 | `"Ejercicio no encontrado"` |
| Ejercicio de otro docente (RN-09) | 403 | `"No tienes permiso para esta acción"` |
| Editar un ejercicio que no está en `draft` | 409 | `"Solo se puede editar un ejercicio sin publicar"` |
| Publicar un ejercicio que no está en `draft` | 409 | `"Este ejercicio ya fue publicado"` |
| Archivar un ejercicio que no está en `published` | 409 | `"Solo se puede archivar un ejercicio publicado"` |
| Datos del ejercicio inválidos (RN-02) | 400 | `"Datos inválidos"` + `details` (`field`: `topicId` / `level` / `statement` / `options` / `correctOption` / `explanation`) |
| Tema inexistente (en el cuerpo o en `?topicId=`) | 404 | `"Tema no encontrado"` |

### `GET /exercises`
`200` → `{ "exercises": [ ...Exercise ] }`; lista vacía si no hay.

### `GET /exercises/topics`
`200` → `{ "topics": [ { "id": 4, "subject": "science", "name": "Células", "publishedCount": 0 } ] }`.
`publishedCount` cuenta los publicados de todos los docentes.

### `POST /exercises`
```json
{ "topicId": 1, "level": 2, "statement": "¿Cuánto es 1/2 + 1/4?",
  "options": ["2/6", "3/4", "1/8", "2/4"], "correctOption": 1,
  "explanation": "Se convierte 1/2 en 2/4 y se suma: 2/4 + 1/4 = 3/4." }
```
`201` → `{ "exercise": { ...Exercise, "status": "draft" } }`. El estado y el autor los pone el servidor: cualquier otro
campo del cuerpo (`id`, `status`, `createdBy`…) se ignora.

- `statement`: 10–500 caracteres. `explanation`: 10–120 (`EXPLANATION_MAX_LENGTH`).
- `options`: exactamente 4, distintas, de 1 a 100 caracteres cada una (`OPTION_MAX_LENGTH`).
- Los largos se miden sin los espacios de los extremos, que no se guardan. El texto se guarda tal cual, también si trae HTML.

### `PATCH /exercises/:id`
Acepta los mismos campos que `POST`, todos opcionales: los que no llegan quedan como estaban.
`200` → `{ "exercise": { ...Exercise } }`, igual que `/publish`, `/archive` y `GET /exercises/:id`.

## Estudiantes (teacher) — Sprint 2

### `POST /courses/:id/students`
```json
{ "displayName": "Carla R.", "username": "carla.r", "password": "temporal123" }
```
`201` → `{ "student": { ...User } }`. Nunca devuelve la contraseña ni su hash. El rol y el curso los pone el servidor:
cualquier otro campo del cuerpo (`role`, `email`, `courseId`…) se ignora.

- `displayName`: nombre e inicial del apellido con punto (`"Carla R."`), hasta 40 caracteres. Un apellido completo da 400 (RN-01).
- `username`: 4–20 caracteres `[a-z0-9._]`, único en toda la plataforma. No es un correo.
- `password`: mínimo 8 caracteres (`MIN_PASSWORD_LENGTH`), no solo espacios, y como máximo 72 bytes (`MAX_PASSWORD_BYTES`).

Errores, en este orden de revisión:

| Error | Código | `error` |
|---|---|---|
| Rol `student` | 403 | `"No tienes permiso para esta acción"` |
| `:id` no es un entero positivo | 400 | `"Datos inválidos"` + `details` (`field`: `id`) |
| Curso inexistente | 404 | `"Curso no encontrado"` |
| Curso de otro docente (RN-09) | 403 | `"No tienes permiso para esta acción"` |
| Datos del estudiante inválidos | 400 | `"Datos inválidos"` + `details` (`field`: `displayName` / `username` / `password`) |
| `username` repetido | 409 | `"Ese nombre de usuario ya existe"` |

### `POST /courses/:id/students/:studentId/password-reset`
Sin cuerpo. El servidor genera una contraseña temporal de 10 caracteres (`TEMP_PASSWORD_LENGTH`) y reemplaza la anterior.
`200` → con la cabecera `Cache-Control: no-store`:
```json
{ "temporaryPassword": "<contraseña temporal>" }
```
Es la **única vez** que se muestra: en la base solo queda su hash bcrypt y no se puede volver a consultar. Si se pierde,
se reinicia otra vez.

Errores, en este orden de revisión:

| Error | Código | `error` |
|---|---|---|
| Rol `student` | 403 | `"No tienes permiso para esta acción"` |
| Demasiados reinicios (R-14) | 429 | `"Demasiados intentos. Espera unos minutos."` |
| `:id` o `:studentId` no es un entero positivo | 400 | `"Datos inválidos"` + `details` (`field`: `id` / `studentId`) |
| Curso inexistente | 404 | `"Curso no encontrado"` |
| Curso de otro docente (RN-09) | 403 | `"No tienes permiso para esta acción"` |
| `:studentId` no existe o no es un estudiante | 404 | `"Estudiante no encontrado"` |
| El estudiante no es de ese curso (RN-09) | 403 | `"No tienes permiso para esta acción"` |

**Límite (R-14):** 10 reinicios por docente cada 15 minutos (`MAX_PASSWORD_RESETS_PER_TEACHER`); cuentan también los fallidos.

**Después de reiniciar:** un token que el estudiante ya tenía sigue valiendo hasta vencer (máximo 2 horas, R-04). Si agotó
sus intentos de login, la contraseña nueva recibe 429 hasta que pase esa ventana de 15 minutos (R-07).

## Ejemplo rápido (curl)
```bash
TOKEN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H 'Content-Type: application/json' \
  -d "{\"login\":\"ana.q\",\"password\":\"$SEED_STUDENT_PASSWORD\"}" | jq -r .token)

SESSION=$(curl -s -X POST http://localhost:3001/api/practice-sessions \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"topicId":1}' | jq -r .session.id)

curl -s http://localhost:3001/api/practice-sessions/$SESSION/next -H "Authorization: Bearer $TOKEN"
```
