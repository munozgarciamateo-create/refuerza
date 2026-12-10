# Prompts por sprint — Refuerza con Claude Code

Cómo usar cada prompt:
1. `/clear` (sesión limpia) al empezar cada tarea.
2. `Shift+Tab` hasta **plan mode** → pegar el prompt → leer el plan.
3. Si el plan está mal: opción **3** para corregirlo (y **anótalo en docs/prompts-log.md**).
4. Si está bien: opción **2. Yes, manually approve edits** (nunca la 1, auto mode).
5. Verifica (`npm test`, `npm run build`, `npm audit --audit-level=high`), lee el diff y pide el commit.

**Por qué este orden:** el Proyecto Integrador pide un **Sprint 0** (repo, arquitectura base,
pipeline y entorno de despliegue) y un **Sprint 1** con un incremento pequeño **coherente con
las historias priorizadas**. Por eso:
- Sprint 0 = la base técnica, que no depende de las entrevistas.
- Sprint 1 = una historia de usuario a la vez, de punta a punta (modelo → servicio → ruta →
  pantalla → tests), cada una en su rama con pull request.
- Dentro de cada historia se sigue trabajando **un prompt por capa** (taller: "módulo por módulo").

## Estado

| Sprint 0 — preparación (sin entrevistas) | Estado |
|---|---|
| M0 Esqueleto + actualización vite/vitest | ✅ `aa07b35`, `0fab179` |
| M0b Renombrar LabReserva → Refuerza | ✅ `e1abc7e` |
| S0-1 Base de datos + semilla ficticia | ⏳ |
| S0-2 Utilidades (constantes, errores, validadores) | |
| S0-3 Middleware + `/health` real | |
| S0-4 Repo en GitHub | |
| S0-5 Pipeline CI (tests, ESLint, `npm audit`, Semgrep) | |
| S0-6 Despliegue automático del esqueleto | |
| S0-7 Arquitectura C4 + tablero con el backlog | |

| Sprint 1 — incremento (después de las entrevistas) | Rama |
|---|---|
| HU-01 Iniciar sesión | `feature/hu-01-login` |
| HU-02 Practicar con retroalimentación inmediata | `feature/hu-02-practica` |
| HU-03 Ver quién necesita refuerzo | `feature/hu-03-panel-refuerzo` |

Sprint 2 / Parte 2 del taller: HU-04 dificultad adaptativa con `/tdd`, seguridad (`/audit-sec`), HU-05, HU-06.

---

# SPRINT 0

## S0-1 — Base de datos (`backend/src/db/`)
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
Commit: `feat(db): migraciones y semilla ficticia (S0-1)`

## S0-2 — Utilidades (`backend/src/utils/`)
```
[ROL] Actúa como ingeniero backend senior.
[CONTEXTO] Revisa @docs/dominio.md (secciones 4 y 5) y @docs/api.md (formato de error) respetando AGENTS.md.
[TAREA ATÓMICA] Propón utils/constants.js (todas las constantes de §4), utils/errors.js (ValidationError, NotFoundError, ForbiddenError, ConflictError con su status) y utils/validators.js (validar ejercicio según RN-02, validar chosenOption, validar username, calcular porcentaje de aciertos, decidir needsReinforcement según RN-08, limitar un nivel entre MIN_LEVEL y MAX_LEVEL).
[RESTRICCIONES]
- Plan mode. Funciones puras: sin Express, sin base de datos.
- Ningún número suelto: todo sale de constants.js.
- No implementes la adaptación de nivel por rachas (RN-07): se hará con /tdd en la Parte 2.
[VERIFICACIÓN] Lista las pruebas unitarias con límites exactos: chosenOption -1, 0, 3 y 4; enunciado de 9, 10, 500 y 501 caracteres; opciones repetidas; 6/10 = 60 % NO necesita refuerzo y 5/10 = 50 % SÍ; nivel 0 → 1 y nivel 4 → 3.
```
Commit: `feat(utils): constantes, errores y validadores (S0-2)`

## S0-3 — Middleware y `/health`
```
[ROL] Actúa como ingeniero backend senior en Express y JWT.
[CONTEXTO] Revisa @docs/api.md (Convenciones y sección Salud) respetando AGENTS.md. Puedes mirar ../medapp/backend/src/middleware como referencia.
[TAREA ATÓMICA] Propón middleware/auth.js (authenticate: valida Bearer JWT y deja req.user = { id, role }; authorize(...roles)), middleware/error.js (notFound y errorHandler que traduzca las clases de utils/errors.js al formato { error, details? }) y el montaje en app.js de GET /api/health, que haga un SELECT 1 real a SQLite y responda 503 si falla. Añade helmet y cors limitado a FRONTEND_URL.
[RESTRICCIONES]
- Plan mode.
- Token ausente, manipulado o expirado → 401. Rol incorrecto → 403.
- errorHandler nunca devuelve stack ni mensajes de SQLite; un error desconocido → 500 genérico.
- No registrar en logs el body de las peticiones (puede traer respuestas o contraseñas).
[VERIFICACIÓN] Lista los tests: sin token, token manipulado, token expirado, rol incorrecto, error desconocido → 500, /health 200 con BD y 503 si la BD falla.
```
Commit: `feat(middleware): auth, roles, errores y health (S0-3)`

## S0-4 — Repo en GitHub (manual, fuera de Claude)
1. En github.com → **New repository** → nombre `refuerza`, **privado**, sin README ni .gitignore.
2. En la terminal:
   ```bash
   cd ~/Desktop/refuerza
   git remote add origin https://github.com/<tu-usuario>/refuerza.git
   git push -u origin main
   ```
3. Settings → Collaborators: invitar a todos los integrantes del equipo.
4. (Recomendado) Settings → Branches → proteger `main`: exigir pull request y que el CI pase.

Desde aquí: **cada tarea en su rama** (`git switch -c ...`) → push → pull request → CI en verde → merge.

## S0-5 — Pipeline CI
```
[ROL] Actúa como ingeniero DevOps senior en GitHub Actions.
[CONTEXTO] Revisa @AGENTS.md (Stack, Dependencias y Comandos de Verificación). Puedes mirar ../medapp/.github/workflows/ci.yml como referencia.
[TAREA ATÓMICA] Propón: (1) ESLint mínimo en backend (CommonJS) y frontend (Vue 3) con script "lint"; (2) .github/workflows/ci.yml que en cada push y pull request ejecute, para backend y frontend: npm ci, npm run lint, npm test, npm audit --audit-level=high y, en frontend, npm run build; (3) un job de Semgrep (SAST) con reglas de JavaScript y seguridad.
[RESTRICCIONES]
- Plan mode.
- Node fijado según AGENTS.md (22.22.2+ o 24.15+), con caché de npm.
- Ningún secreto en el YAML. Permisos mínimos (permissions: contents: read).
- El pipeline debe fallar si falla cualquier paso.
[VERIFICACIÓN] Explica cada job y cada paso (lo vamos a defender oralmente) y cómo lo probamos: rama nueva, push y pull request.
```
Rama: `chore/ci` → PR → este PR es buen candidato para la **revisión de código con IA**.

## S0-6 — Despliegue automático del esqueleto
```
[ROL] Actúa como ingeniero DevOps senior.
[CONTEXTO] Revisa @AGENTS.md y @docs/api.md (sección Salud). El backend usa SQLite y el frontend es Vue + Vite. Necesitamos desplegar automáticamente en un entorno gratuito y accesible (Render, Railway, Fly.io u otro) cada vez que main pase el CI.
[TAREA ATÓMICA] Propón 2 opciones de despliegue, con pros y contras (costo, persistencia de SQLite, dificultad, cómo se dispara desde el CI). Después de que elijamos una, propón los archivos necesarios (Dockerfile o configuración del proveedor, job de deploy en GitHub Actions que corra solo si el CI pasa) y las variables de entorno.
[RESTRICCIONES]
- Plan mode. No crees archivos hasta que elijamos.
- JWT_SECRET y demás secretos solo como secretos del proveedor o de GitHub, nunca en el repo.
- La base de datos desplegada solo con la semilla ficticia.
[VERIFICACIÓN] Indica cómo comprobamos el despliegue: URL pública, GET /api/health = 200 y captura de la ejecución del pipeline.
```
Rama: `chore/deploy` → PR.

## S0-7 — Arquitectura C4 y tablero
```
[ROL] Actúa como arquitecto de software.
[CONTEXTO] Revisa @AGENTS.md, @docs/dominio.md y @docs/api.md.
[TAREA ATÓMICA] Propón docs/arquitectura.md con: diagrama C4 nivel 1 (contexto: docente, estudiante, Refuerza), nivel 2 (contenedores: SPA Vue, API Express, SQLite, pipeline y plataforma de despliegue) y nivel 3 (componentes del backend por capas), en Mermaid, más una tabla de controles de seguridad aplicados y planificados (RNF-01, RNF-02).
[RESTRICCIONES]
- Plan mode. Solo documentación.
- No inventes tecnologías que no usamos.
[VERIFICACIÓN] Explica cada diagrama en 2–3 líneas para la defensa.
```
Tablero: crear un **GitHub Project** (tablero) con columnas *Backlog / Sprint 0 / Sprint 1 / En progreso / Hecho*,
una tarjeta (issue) por HU-01..HU-08 con sus criterios de aceptación de `dominio.md` §7, y las tareas S0-x.
Capturas al inicio y al final de cada sprint.

---

# SPRINT 1 (después de las entrevistas)

Antes de empezar: ajustar `docs/dominio.md` (HU, constantes, RNF) con lo aprendido en las
entrevistas y commitearlo.

Para cada historia:
```bash
git switch main && git pull
git switch -c feature/hu-0X-nombre
# ...prompts de la historia, un commit por prompt...
git push -u origin feature/hu-0X-nombre      # luego abrir el pull request en GitHub
```

## HU-01 Iniciar sesión — `feature/hu-01-login`

**HU-01a Backend**
```
[ROL] Actúa como ingeniero backend senior en Node.js, bcryptjs y jsonwebtoken.
[CONTEXTO] Revisa @docs/dominio.md (§2, HU-01, RN-01) y @docs/api.md (Autenticación) respetando AGENTS.md.
[TAREA ATÓMICA] Propón models/user.model.js (buscar por email o username), services/auth.service.js (login y getMe), controllers y routes de /api/auth.
[RESTRICCIONES]
- Plan mode. Respeta las capas. No existe registro público.
- Mismo error para usuario inexistente y contraseña incorrecta. El JWT solo lleva sub y role.
- Nunca devolver passwordHash.
[VERIFICACIÓN] Tests unitarios del servicio y de integración (Supertest) de 200, 400 y 401, y /auth/me con y sin token.
```

**HU-01b Frontend**
```
[ROL] Actúa como ingeniero frontend senior en Vue 3 + Pinia con foco en accesibilidad.
[CONTEXTO] Revisa @docs/api.md (Autenticación) y @docs/dominio.md (HU-01, RNF-03, RNF-04). Puedes mirar ../medapp/frontend/src/services/api.js y stores/ como referencia.
[TAREA ATÓMICA] Propón services/api.js (interceptor de token; un 401 limpia TODA la sesión), store auth, vista Login y guardas del router por rol (teacher → panel docente, student → temas).
[RESTRICCIONES]
- Plan mode. Mobile-first, texto ≥ 16 px, botones grandes, contraste AA, navegable con teclado. Sin librerías de UI pesadas. Nunca v-html.
[VERIFICACIÓN] Tests del store y del router por rol.
```

## HU-02 Practicar con retroalimentación — `feature/hu-02-practica`

**HU-02a Modelos y servicio**
```
[ROL] Actúa como ingeniero backend senior en Node.js + better-sqlite3.
[CONTEXTO] Revisa @docs/dominio.md (RN-04, RN-05, RN-06, RN-08, RN-09, HU-02) y @docs/api.md (Práctica) respetando AGENTS.md.
[TAREA ATÓMICA] Propón topic.model.js, exercise.model.js, session.model.js, attempt.model.js y services/topic.service.js y practice.service.js (iniciar sesión, siguiente pregunta, responder, completar).
[RESTRICCIONES]
- Plan mode. SQL parametrizado solo en models; sin req/res en services.
- Ninguna función que sirva al estudiante devuelve correct_option ni explanation antes de responder.
- Casos borde explícitos: tema con menos de 5 publicados, segunda sesión en curso del mismo tema, /next con pregunta pendiente (devuelve la misma), responder un exerciseId que no es el pendiente, responder dos veces, sesión completada, sin ejercicios en el nivel.
- El nivel queda fijo: la adaptación (RN-07) se hará con /tdd. Deja un único punto de extensión para ella.
[VERIFICACIÓN] Lista las firmas y las pruebas unitarias de cada caso borde.
```

**HU-02b Rutas**
```
[ROL] Actúa como ingeniero backend senior en Express.
[CONTEXTO] Revisa @docs/api.md (Temas y Práctica) respetando AGENTS.md.
[TAREA ATÓMICA] Propón controllers y routes de /api/topics y /api/practice-sessions.
[RESTRICCIONES]
- Plan mode. Controllers sin SQL ni reglas. authorize('student') donde corresponda.
- Respuestas exactamente con la forma de api.md.
[VERIFICACIÓN] Tests de integración con Supertest: cada código de estado de la tabla de api.md; GET /next nunca trae correctOption; un estudiante no puede ver ni responder la sesión de otro.
```

**HU-02c Pantallas**
```
[ROL] Actúa como ingeniero frontend senior en Vue 3 con foco en accesibilidad y conexiones lentas.
[CONTEXTO] Revisa @docs/dominio.md (HU-02, RNF-03, RNF-04) y @docs/api.md (Práctica).
[TAREA ATÓMICA] Propón el store practice y las vistas: lista de temas, pantalla de práctica (pregunta, 4 opciones, retroalimentación con la explicación, botón "Siguiente") y resumen final.
[RESTRICCIONES]
- Plan mode. Una petición por pregunta, nada de precargar. Estados de carga y de error visibles. Nunca v-html.
[VERIFICACIÓN] Tests: el componente de pregunta muestra la retroalimentación solo después de responder; el resumen muestra aciertos y porcentaje.
```

## HU-03 Ver quién necesita refuerzo — `feature/hu-03-panel-refuerzo`

**HU-03a Backend**
```
[ROL] Actúa como ingeniero backend senior.
[CONTEXTO] Revisa @docs/dominio.md (RN-08, RN-09, HU-03) y @docs/api.md (Panel del docente) respetando AGENTS.md.
[TAREA ATÓMICA] Propón course.model.js, la consulta de progreso por curso y tema, services/progress.service.js, y controllers y routes de /api/courses/mine y /api/courses/:id/progress.
[RESTRICCIONES]
- Plan mode. Anti-IDOR: un teacher solo sus cursos; un student → 403.
- Orden: primero needs_reinforcement. 60 % exacto = ok.
[VERIFICACIÓN] Tests unitarios y de integración: curso ajeno 403, estudiante sin práctica = no_practice, umbral exacto.
```

**HU-03b Pantalla**
```
[ROL] Actúa como ingeniero frontend senior en Vue 3.
[CONTEXTO] Revisa @docs/dominio.md (HU-03, RNF-04) y @docs/api.md (Panel del docente).
[TAREA ATÓMICA] Propón el store teacher y la vista del panel: elegir curso y tema, tabla de estudiantes con estado (necesita refuerzo primero), accesible y usable en celular.
[RESTRICCIONES]
- Plan mode. El estado no se comunica solo con color (texto o ícono además del color).
[VERIFICACIÓN] Tests del store y de la tabla.
```

Al cerrar el Sprint 1: los 3 PR mergeados, pipeline en verde, despliegue actualizado, capturas del
tablero y la retrospectiva escrita.
