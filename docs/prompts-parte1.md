# Prompts de la Parte 1 (paso 1.3) — LabReserva con Claude Code

Cómo usar cada prompt:
1. `/clear` (sesión limpia) al empezar cada módulo.
2. `Shift+Tab` hasta **plan mode** → pegar el prompt → leer el plan.
3. Si el plan está mal, corrígelo en el chat (y **anótalo en docs/prompts-log.md**).
4. Si está bien, apruébalo eligiendo la opción que **pide permiso para cada edición** (no la de auto-aceptar).
5. `!cd backend && npm test` → `!git diff --stat` → lee el diff → commit.

Todos los prompts siguen la fórmula de 5 bloques de la guía.

---

## M0 — Esqueleto del proyecto
```
[ROL] Actúa como ingeniero full-stack senior en Node.js y Vue 3.
[CONTEXTO] Lee @AGENTS.md, @docs/dominio.md y @docs/api.md. La carpeta ../medapp es la app de referencia: imita su estructura de carpetas y sus versiones de dependencias.
[TAREA ATÓMICA] Propón el esqueleto: backend/package.json (scripts dev, start, test), backend/vitest.config.js, backend/src/app.js vacío que exporte app, backend/src/config.js, backend/.env.example, y frontend creado con Vite + Vue 3 + Pinia + Vue Router + Axios + Vitest.
[RESTRICCIONES]
- Estamos en plan mode: no crees archivos todavía.
- CommonJS en el backend. Sin lógica de negocio todavía. Sin dependencias que MedApp no use (salvo que lo justifiques).
- config.js debe fallar al arrancar si falta JWT_SECRET fuera de tests (no uses un secreto por defecto como MedApp).
[VERIFICACIÓN] Lista los archivos a crear, las dependencias con versión y cómo compruebo que `npm test` corre (aunque haya 0 tests).
```

## M1 — Base de datos (`backend/src/db/`)
```
[ROL] Actúa como ingeniero backend senior en Node.js + better-sqlite3.
[CONTEXTO] Revisa @docs/dominio.md (secciones 3 y 8) respetando las reglas de AGENTS.md.
[TAREA ATÓMICA] Propón backend/src/db/database.js (conexión, `:memory:` en tests), migrations.js (tablas users, labs, reservations con CHECK de role y status, FOREIGN KEY e índices) y seed.js con los datos de la sección 8.
[RESTRICCIONES]
- Plan mode: no modifiques archivos todavía.
- Nombres de columnas en snake_case exactamente como en dominio.md §3.
- La semilla no debe duplicar datos si se ejecuta dos veces.
[VERIFICACIÓN] Muestra el SQL de las migraciones y qué test escribirías para comprobar que las tablas y la semilla existen.
```

## M2 — Utilidades (`backend/src/utils/`)
```
[ROL] Actúa como ingeniero backend senior.
[CONTEXTO] Revisa @docs/dominio.md (secciones 4 y 5) y @docs/api.md (formato de error) respetando AGENTS.md.
[TAREA ATÓMICA] Propón utils/constants.js (todas las constantes de §4), utils/errors.js (ValidationError, NotFoundError, ForbiddenError, ConflictError con su status) y utils/validators.js (fecha YYYY-MM-DD, hora HH:MM, múltiplo de 30 min, duración, rango de horario, haySolape(inicioA, finA, inicioB, finB), email).
[RESTRICCIONES]
- Plan mode. Funciones puras: sin Express, sin base de datos.
- Ningún número suelto: todo sale de constants.js.
- Las fechas "hoy/ahora" se calculan en America/La_Paz y se pueden inyectar en los tests (no uses Date directamente dentro de la lógica sin poder sustituirla).
[VERIFICACIÓN] Lista las pruebas unitarias, incluyendo los límites exactos: 07:00 válido, 06:30 inválido, 21:00 como fin válido, 180 min válido, 210 inválido, 10:00–11:00 vs 11:00–12:00 sin solape.
```

## M3 — Modelos (`backend/src/models/`)
```
[ROL] Actúa como ingeniero backend senior en better-sqlite3.
[CONTEXTO] Revisa @docs/dominio.md §3 y @docs/api.md (objeto Reservation en camelCase) respetando AGENTS.md.
[TAREA ATÓMICA] Propón user.model.js, lab.model.js y reservation.model.js con las consultas necesarias para la API (crear, buscar por id, listar con filtros, buscar reservas approved que se solapen en un lab y fecha, contar reservas activas futuras de un estudiante, cambiar estado).
[RESTRICCIONES]
- Plan mode.
- Solo SQL parametrizado con `?`. Nunca concatenar strings en SQL.
- Sin reglas de negocio: el modelo no decide si algo está permitido.
- El mapeo snake_case → camelCase vive aquí. Nunca devolver password_hash fuera de user.model.
[VERIFICACIÓN] Lista funciones con su firma y qué devuelven.
```

## M4 — Servicio de autenticación (`services/auth.service.js`)
```
[ROL] Actúa como ingeniero backend senior en Node.js, bcryptjs y jsonwebtoken.
[CONTEXTO] Revisa @docs/dominio.md (§2, CU-01) y @docs/api.md (sección Autenticación) respetando AGENTS.md.
[TAREA ATÓMICA] Propón services/auth.service.js con register, login y getMe.
[RESTRICCIONES]
- Plan mode. Cero req/res de Express.
- register SIEMPRE crea rol student e ignora cualquier `role` recibido.
- login devuelve el mismo error para email inexistente y contraseña incorrecta.
- Lanza los errores de utils/errors.js.
[VERIFICACIÓN] Lista los tests unitarios (incluye: intento de registrarse como lab_manager queda como student; email duplicado → ConflictError).
```

## M5 — Servicio de laboratorios y reservas (`services/`)
```
[ROL] Actúa como ingeniero backend senior en Node.js + Express + better-sqlite3.
[CONTEXTO] Revisa @docs/dominio.md y @docs/api.md respetando las reglas de AGENTS.md.
[TAREA ATÓMICA] Propón el diseño de backend/src/services/lab.service.js y backend/src/services/reservation.service.js para: listar/crear/editar labs, disponibilidad, crear reserva (RN-01 a RN-06), listar (mías / todas con filtros), ver detalle con RN-10, aprobar (RN-07) y rechazar (RN-08).
[RESTRICCIONES]
- No modifiques archivos todavía (estamos en plan mode).
- Cero dependencias de Express (req/res) en services/.
- Maneja explícitamente los casos borde definidos en @docs/dominio.md.
- NO implementes cancelar (RN-09): se hará en la Parte 2 con /tdd.
[VERIFICACIÓN] Lista qué archivos se crearán, las firmas, el orden de las validaciones y qué pruebas unitarias debemos escribir.
```

## M6 — Middleware (`backend/src/middleware/`)
```
[ROL] Actúa como ingeniero backend senior en Express y JWT.
[CONTEXTO] Revisa @docs/api.md (Convenciones: autenticación, formato de error y códigos) respetando AGENTS.md. Puedes mirar ../medapp/backend/src/middleware como referencia.
[TAREA ATÓMICA] Propón middleware/auth.js (authenticate: valida Bearer JWT y deja req.user = { id, role }; authorize(...roles)) y middleware/error.js (notFound y errorHandler que traduzca las clases de utils/errors.js al formato { error, details? }).
[RESTRICCIONES]
- Plan mode.
- Token ausente, manipulado o expirado → 401. Rol incorrecto → 403.
- errorHandler nunca devuelve stack ni mensajes de SQLite; un error desconocido → 500 genérico.
[VERIFICACIÓN] Lista los tests (sin token, token manipulado, token expirado, rol incorrecto, error desconocido → 500).
```

## M7 — Controladores, rutas y `app.js`
```
[ROL] Actúa como ingeniero backend senior en Express.
[CONTEXTO] Revisa @docs/api.md (todas las rutas) respetando AGENTS.md.
[TAREA ATÓMICA] Propón controllers/ y routes/ para auth, labs y reservations, y el montaje en app.js (incluye GET /api/health que haga un SELECT 1 a SQLite y responda 503 si falla).
[RESTRICCIONES]
- Plan mode.
- Los controllers solo leen req, llaman al service y responden. Sin SQL ni reglas de negocio.
- Cada ruta con el authorize() del rol que indica api.md.
- Respuestas exactamente con la forma de api.md (por ejemplo { reservation: ... }).
[VERIFICACIÓN] Lista los tests de integración con Supertest y DB :memory:, al menos uno por código de estado de cada endpoint (200/201, 400, 401, 403, 404, 409). Usa fechas relativas a hoy (helper futureDate), nunca fechas fijas.
```

## M8 — Frontend: cliente API y stores
```
[ROL] Actúa como ingeniero frontend senior en Vue 3 + Pinia + Axios.
[CONTEXTO] Revisa @docs/api.md respetando AGENTS.md. Puedes mirar ../medapp/frontend/src/services/api.js y stores/ como referencia.
[TAREA ATÓMICA] Propón frontend/src/services/api.js (instancia Axios con interceptor de token y manejo de 401 que limpie TODA la sesión) y los stores Pinia auth y reservations.
[RESTRICCIONES]
- Plan mode. Sin vistas todavía.
- Los nombres de campos son los de api.md (camelCase).
[VERIFICACIÓN] Lista los tests de los stores y de api.js.
```

## M9 — Frontend: router y vistas
```
[ROL] Actúa como ingeniero frontend senior en Vue 3.
[CONTEXTO] Revisa @docs/dominio.md (casos de uso) y @docs/api.md respetando AGENTS.md.
[TAREA ATÓMICA] Propón el router (rutas protegidas por rol) y las vistas: Login, Registro, Panel del estudiante (laboratorios, disponibilidad, solicitar reserva, mis reservas) y Panel del encargado (pendientes con aprobar/rechazar con motivo, gestión de laboratorios).
[RESTRICCIONES]
- Plan mode. Componentes pequeños; la lógica de llamadas va en stores, no en las vistas.
- Nunca usar v-html con datos del usuario.
[VERIFICACIÓN] Lista componentes, rutas y tests (router por rol, un componente de tarjeta de reserva).
```
