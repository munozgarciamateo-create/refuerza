# Prompts de la Parte 1 (paso 1.3) — Refuerza con Claude Code

Cómo usar cada prompt:
1. `/clear` (sesión limpia) al empezar cada módulo.
2. `Shift+Tab` hasta **plan mode** → pegar el prompt → leer el plan.
3. Si el plan está mal, corrígelo con la opción **3** (y **anótalo en docs/prompts-log.md**).
4. Si está bien: opción **2. Yes, manually approve edits** (nunca la 1, auto mode).
5. Verifica (`npm test`, `npm run build`, `npm audit --audit-level=high`), lee el diff y pide el commit.

Alcance: el Proyecto Integrador pide un incremento **pequeño**. Estos módulos construyen el
**Sprint 1 = HU-01 (login), HU-02 (practicar con retroalimentación) y HU-03 (panel de refuerzo)**.
Crear ejercicios, crear estudiantes y la dificultad adaptativa quedan para el Sprint 2 / Parte 2.

| Módulo | Estado |
|---|---|
| M0 Esqueleto + actualización de vite/vitest | ✅ hecho (commits `aa07b35`, `0fab179`) |
| M0b Renombrar LabReserva → Refuerza | ⏳ siguiente |
| M1 a M9 | pendientes |

---

## M0b — Renombrar el proyecto en el código
```
[ROL] Actúa como ingeniero full-stack senior.
[CONTEXTO] El equipo cambió el dominio del proyecto: ya no es LabReserva (reservas de laboratorio) sino Refuerza (práctica personalizada para colegios de secundaria). Lee @AGENTS.md, @docs/dominio.md y @docs/api.md, que ya están actualizados.
[TAREA ATÓMICA] Propón los cambios para reemplazar toda referencia a LabReserva/labreserva en el código del esqueleto (package.json de backend y frontend, nombre del archivo de base de datos en config.js y .env.example, index.html, HomeView.vue) y en .claude/commands/audit-sec.md (los campos a revisar por XSS ahora son statement, explanation, options y displayName; los riesgos clave son IDOR entre cursos y filtrar correctOption antes de responder).
[RESTRICCIONES]
- Plan mode: no edites todavía.
- No cambies versiones de dependencias. Regenera los package-lock.json solo con npm install si cambia el name.
- No toques docs/ (ya está actualizado).
[VERIFICACIÓN] Lista cada archivo y línea a cambiar. Al final, `grep -ri labreserva --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=dist .` no debe devolver nada fuera de docs/prompts-log.md y docs/RESUMEN-AVANCE.md, y npm test y npm run build deben pasar.
```

## M1 — Base de datos (`backend/src/db/`)
```
[ROL] Actúa como ingeniero backend senior en Node.js + better-sqlite3.
[CONTEXTO] Revisa @docs/dominio.md (secciones 3, 4 y 9) respetando las reglas de AGENTS.md.
[TAREA ATÓMICA] Propón backend/src/db/database.js (conexión, `:memory:` en tests, foreign_keys ON), migrations.js (tablas users, courses, topics, exercises, practice_sessions y attempts con CHECK de role, subject, status y level, FOREIGN KEY, UNIQUE(session_id, exercise_id) e índices) y seed.js con los datos ficticios de la sección 9 (incluye 5 ejercicios publicados por nivel para "Fracciones" y "Ecuaciones lineales", con enunciado, 4 opciones, respuesta correcta y explicación pedagógica).
[RESTRICCIONES]
- Plan mode: no modifiques archivos todavía.
- Nombres de columnas en snake_case exactamente como en dominio.md §3.
- La semilla no debe duplicar datos si se ejecuta dos veces. Solo datos ficticios.
- Instala better-sqlite3 y bcryptjs en versiones que compilen con mi Node 26 y pasen npm audit --audit-level=high.
[VERIFICACIÓN] Muestra el SQL de las migraciones y los tests que escribirías: tablas creadas, semilla idempotente, CHECK que rechaza un role inválido y UNIQUE que rechaza un segundo intento del mismo ejercicio en una sesión.
```

## M2 — Utilidades (`backend/src/utils/`)
```
[ROL] Actúa como ingeniero backend senior.
[CONTEXTO] Revisa @docs/dominio.md (secciones 4 y 5) y @docs/api.md (formato de error) respetando AGENTS.md.
[TAREA ATÓMICA] Propón utils/constants.js (todas las constantes de §4), utils/errors.js (ValidationError, NotFoundError, ForbiddenError, ConflictError con su status) y utils/validators.js (validar ejercicio según RN-02, validar chosenOption, validar username, calcular porcentaje de aciertos, decidir needsReinforcement según RN-08, limitar un nivel entre MIN_LEVEL y MAX_LEVEL).
[RESTRICCIONES]
- Plan mode. Funciones puras: sin Express, sin base de datos.
- Ningún número suelto: todo sale de constants.js.
- No implementes todavía la adaptación de nivel por rachas (RN-07): se hará con /tdd en la Parte 2.
[VERIFICACIÓN] Lista las pruebas unitarias con límites exactos: chosenOption -1, 0, 3 y 4; enunciado de 9, 10, 500 y 501 caracteres; opciones repetidas; 6/10 = 60 % NO necesita refuerzo y 5/10 = 50 % SÍ; nivel 0 → 1 y nivel 4 → 3.
```

## M3 — Modelos (`backend/src/models/`)
```
[ROL] Actúa como ingeniero backend senior en better-sqlite3.
[CONTEXTO] Revisa @docs/dominio.md §3 y @docs/api.md (objetos User, Question, Session) respetando AGENTS.md.
[TAREA ATÓMICA] Propón user.model.js, course.model.js, topic.model.js, exercise.model.js, session.model.js y attempt.model.js con las consultas que necesitan HU-01, HU-02 y HU-03: buscar usuario por email o username, temas con su número de publicados, elegir un ejercicio publicado no usado en la sesión por tema y nivel, crear y actualizar sesión, registrar intento, última sesión completada por estudiante y tema, progreso de un curso por tema.
[RESTRICCIONES]
- Plan mode.
- Solo SQL parametrizado con `?`. Nunca concatenar strings en SQL.
- Sin reglas de negocio: el modelo no decide si algo está permitido.
- El mapeo snake_case → camelCase vive aquí. user.model nunca devuelve password_hash salvo en la función que usa el login. Ninguna función que sirva a estudiantes devuelve correct_option ni explanation.
[VERIFICACIÓN] Lista funciones con su firma y qué devuelven, y cómo probarías la consulta del progreso del curso.
```

## M4 — Servicio de autenticación (`services/auth.service.js`)
```
[ROL] Actúa como ingeniero backend senior en Node.js, bcryptjs y jsonwebtoken.
[CONTEXTO] Revisa @docs/dominio.md (§2, HU-01) y @docs/api.md (sección Autenticación) respetando AGENTS.md.
[TAREA ATÓMICA] Propón services/auth.service.js con login (email para teacher o username para student) y getMe.
[RESTRICCIONES]
- Plan mode. Cero req/res de Express.
- No existe registro público (RN-01): no crees register.
- login devuelve el mismo error para usuario inexistente y contraseña incorrecta.
- El JWT solo lleva sub y role; expiración desde config.
- Lanza los errores de utils/errors.js.
[VERIFICACIÓN] Lista los tests unitarios: login de teacher por email, login de student por username, contraseña incorrecta y usuario inexistente con el mismo mensaje, el usuario devuelto no trae passwordHash.
```

## M5 — Servicios de práctica y progreso (`services/`)
```
[ROL] Actúa como ingeniero backend senior en Node.js + Express + better-sqlite3.
[CONTEXTO] Revisa @docs/dominio.md (RN-04 a RN-09, HU-02, HU-03) y @docs/api.md respetando las reglas de AGENTS.md.
[TAREA ATÓMICA] Propón el diseño de backend/src/services/topic.service.js, practice.service.js (iniciar sesión, siguiente pregunta, responder, completar) y progress.service.js (mis cursos y progreso de un curso por tema).
[RESTRICCIONES]
- No modifiques archivos todavía (estamos en plan mode).
- Cero dependencias de Express (req/res) en services/.
- Maneja explícitamente los casos borde: tema con menos de 5 publicados, segunda sesión en curso del mismo tema, pedir /next con pregunta pendiente (devuelve la misma), responder un exerciseId que no es el pendiente, responder dos veces, sesión completada, sin ejercicios disponibles en el nivel.
- El nivel se mantiene fijo durante la sesión: la adaptación (RN-07) se hará con /tdd en la Parte 2. Deja un único punto de extensión claro para ella.
- Anti-IDOR (RN-09): un student solo su sesión; un teacher solo cursos propios.
[VERIFICACIÓN] Lista los archivos, las firmas, el orden de las validaciones y las pruebas unitarias que debemos escribir.
```

## M6 — Middleware (`backend/src/middleware/`)
```
[ROL] Actúa como ingeniero backend senior en Express y JWT.
[CONTEXTO] Revisa @docs/api.md (Convenciones: autenticación, formato de error y códigos) respetando AGENTS.md. Puedes mirar ../medapp/backend/src/middleware como referencia.
[TAREA ATÓMICA] Propón middleware/auth.js (authenticate: valida Bearer JWT y deja req.user = { id, role }; authorize(...roles)) y middleware/error.js (notFound y errorHandler que traduzca las clases de utils/errors.js al formato { error, details? }).
[RESTRICCIONES]
- Plan mode.
- Token ausente, manipulado o expirado → 401. Rol incorrecto → 403.
- errorHandler nunca devuelve stack ni mensajes de SQLite; un error desconocido → 500 genérico. No registrar en logs el body de las peticiones (puede traer respuestas o contraseñas).
[VERIFICACIÓN] Lista los tests (sin token, token manipulado, token expirado, rol incorrecto, error desconocido → 500).
```

## M7 — Controladores, rutas y `app.js`
```
[ROL] Actúa como ingeniero backend senior en Express.
[CONTEXTO] Revisa @docs/api.md (rutas de Sprint 1: health, auth, topics, practice-sessions, courses) respetando AGENTS.md.
[TAREA ATÓMICA] Propón controllers/ y routes/ para esas rutas y el montaje en app.js, incluido GET /api/health que haga un SELECT 1 a SQLite y responda 503 si falla.
[RESTRICCIONES]
- Plan mode.
- Los controllers solo leen req, llaman al service y responden. Sin SQL ni reglas de negocio.
- Cada ruta con el authorize() del rol que indica api.md. No implementes las rutas marcadas Sprint 2.
- Respuestas exactamente con la forma de api.md (por ejemplo { question: ... }).
[VERIFICACIÓN] Lista los tests de integración con Supertest y DB :memory:, al menos uno por código de estado de cada endpoint (200/201, 400, 401, 403, 404, 409). Incluye: GET /next nunca trae correctOption; un student no ve la sesión de otro; un teacher no ve el progreso de un curso ajeno.
```

## M8 — Frontend: cliente API y stores
```
[ROL] Actúa como ingeniero frontend senior en Vue 3 + Pinia + Axios.
[CONTEXTO] Revisa @docs/api.md respetando AGENTS.md. Puedes mirar ../medapp/frontend/src/services/api.js y stores/ como referencia.
[TAREA ATÓMICA] Propón frontend/src/services/api.js (interceptor de token y manejo de 401 que limpie TODA la sesión) y los stores Pinia auth, practice (sesión actual, pregunta, última retroalimentación, resumen) y teacher (cursos y progreso).
[RESTRICCIONES]
- Plan mode. Sin vistas todavía.
- Los nombres de campos son los de api.md (camelCase).
- Peticiones pequeñas: nada de precargar todas las preguntas (conectividad limitada, RNF-03).
[VERIFICACIÓN] Lista los tests de los stores y de api.js.
```

## M9 — Frontend: router y vistas
```
[ROL] Actúa como ingeniero frontend senior en Vue 3 con foco en accesibilidad.
[CONTEXTO] Revisa @docs/dominio.md (HU-01, HU-02, HU-03 y RNF-03, RNF-04) y @docs/api.md respetando AGENTS.md.
[TAREA ATÓMICA] Propón el router (rutas protegidas por rol) y las vistas: Login; Estudiante: lista de temas, pantalla de práctica (pregunta, 4 opciones, retroalimentación con la explicación, botón "Siguiente") y resumen final; Docente: elegir curso y tema, tabla de estudiantes con su estado (necesita refuerzo primero).
[RESTRICCIONES]
- Plan mode. Componentes pequeños; la lógica de llamadas va en stores, no en las vistas.
- Mobile-first, texto ≥ 16 px, botones grandes, contraste AA, navegable con teclado; sin librerías de UI pesadas.
- Nunca usar v-html con datos del servidor.
[VERIFICACIÓN] Lista componentes, rutas y tests (router por rol, componente de pregunta que muestra la retroalimentación después de responder).
```
