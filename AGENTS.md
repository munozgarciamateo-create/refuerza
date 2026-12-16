# AGENTS.md — Reglas del Proyecto Refuerza

Plataforma de práctica personalizada para colegios de secundaria (Proyecto Integrador,
línea 2). Roles `teacher` y `student` (menor de edad). Flujos de estado:
ejercicio `draft → published → archived`; sesión de práctica `in_progress → completed`.
Basado en la arquitectura de MedApp.

## Stack y Arquitectura
- Backend: Node.js + Express + better-sqlite3 (`backend/src/`), CommonJS.
- Frontend: Vue 3 + Vite + Pinia + Axios (`frontend/src/`).
- Tests: Vitest + Supertest (`backend/tests/`, `frontend/tests/`); SQLite `:memory:` en tests.
- Node.js 22.22.2+ o 24.15+ (exigido por jsdom 31 y vitest 5); CI y Docker deben usar una de esas versiones.

## Estructura Obligatoria (Separación de Capas)
- `backend/src/db/`: conexión SQLite, migraciones y semilla.
- `backend/src/models/`: únicamente consultas SQL **parametrizadas** (`?`) y mapeo snake_case → camelCase.
- `backend/src/services/`: lógica de negocio pura (sin `req` ni `res` de Express). Lanza errores de `utils/errors.js`.
- `backend/src/controllers/` y `routes/`: manejo HTTP y enrutamiento. Nada de SQL ni reglas de negocio.
- `backend/src/middleware/`: JWT, autorización por rol y manejo centralizado de errores.
- `backend/src/utils/`: validadores puros, `constants.js` y clases de error (`ValidationError`→400, `NotFoundError`→404, `ForbiddenError`→403, `ConflictError`→409).
- Flujo de una petición: `route → middleware(auth/rol) → controller → service → model → db`. Nunca saltarse una capa.

## Reglas de Código Limpio (Obligatorias)
- Funciones pequeñas con responsabilidad única (SRP).
- Prohibido usar números mágicos: usar las constantes de `docs/dominio.md` §4 desde `utils/constants.js`.
- Evitar condicionales negativas complejas; booleanos con prefijo claro (`esCorrecta`, `tienePermiso`, `necesitaRefuerzo`).
- Prohibido mezclar SQL dentro de `controllers/` o `routes/`.
- Toda respuesta de error usa el formato único de `docs/api.md` (`{ error, details? }`).
- La API habla camelCase; la base de datos snake_case.

## Privacidad de Menores (Obligatorio)
- Solo datos **ficticios** en semillas, tests y ejemplos. Nunca datos reales de estudiantes, notas o familias, tampoco en prompts.
- Minimización: de un estudiante solo se guarda `display_name` (nombre + inicial), `username` y su curso.
- La API nunca devuelve `password_hash`, y un estudiante nunca recibe `correctOption` ni `explanation` antes de responder.
- Los logs no registran contraseñas, tokens, respuestas ni nombres de estudiantes.
- Cada endpoint verifica rol **y** pertenencia (anti-IDOR, RN-09).

## Dependencias
- Las dependencias deben pasar `npm audit --audit-level=high`; no copiar versiones de MedApp con vulnerabilidades conocidas.
- `express-rate-limit` (límite de intentos de login, R-07) está fijado a versión exacta (`8.7.6`, `--save-exact`); al subirlo, revisar `npm audit` y el changelog.

## Documentación de Referencia
- Antes de implementar o modificar endpoints, leer `docs/dominio.md` y `docs/api.md`.
- Si cambias un endpoint, actualiza `docs/api.md` en el mismo commit.
- Ante ambigüedad en los requisitos, preguntar antes de asumir.
- Plan de pruebas, resultados y registro de defectos: `docs/qa-plan.md`.
- Revisión de código con IA (hallazgos y decisiones): `docs/revision-ia.md`.
- Errores de la IA y reglas nuevas derivadas: registrar en `docs/prompts-log.md`.

## Comandos del Equipo
- `/tdd <requisito>`: ciclo Red-Green-Refactor (`.claude/commands/tdd.md`).
- `/audit-sec`: auditoría OWASP API Top 10 sin editar archivos (`.claude/commands/audit-sec.md`).
- Si se trabaja con varias sesiones de IA a la vez, cada una va en su rama; se unen a main de a una, y antes de subir una rama se trae main (`git merge origin/main`) y se corren todas las pruebas.

## Comandos de Verificación
- Lint: `cd backend && npm run lint` y `cd frontend && npm run lint`
- Backend tests: `cd backend && npm test`
- Frontend tests: `cd frontend && npm test`
- Frontend build: `cd frontend && npm run build`
- Auditoría: `cd backend && npm audit --audit-level=high` y `cd frontend && npm audit --audit-level=high`
- Un cambio no está terminado hasta que todos estos pasan.

## Operación
- **CI**: `.github/workflows/ci.yml` corre lint, tests, audit, build y Semgrep en cada push y PR. Las acciones de GitHub se fijan por SHA (Semgrep lo exige).
- **Docker**: `Dockerfile` multi-etapa en la raíz (build de Vite + backend sin devDependencies, usuario `node`, `HEALTHCHECK` a `/api/health`). Ningún secreto en la imagen ni en `ARG`/`ENV`.
- **Frontend en producción**: Express lo sirve desde `FRONTEND_DIST` (mismo dominio que la API, sin CORS). Sin esa variable (desarrollo y tests) no se monta.
- **Salud**: `GET /api/health` (consulta real a SQLite); Render lo usa como `healthCheckPath`.
- **Despliegue**: Render, plan gratis, según `render.yaml`. Auto-deploy apagado; el job `deploy` de CI llama al Deploy Hook con el SHA solo si `backend`, `frontend` y `semgrep` pasan en un push a `main`.
- **Secretos**: `JWT_SECRET` y `OBSERVATIONS_ENCRYPTION_KEY` (cifra las observaciones; no cambiarla ni perderla) los genera Render; `SEED_TEACHER_PASSWORD` y `SEED_STUDENT_PASSWORD` se cargan en el panel de Render; `RENDER_DEPLOY_HOOK_URL` es secreto del environment `production` de GitHub. Nunca en el repo.
- **Datos**: la demo usa `SEED_DEMO_DATA=true` (solo datos ficticios). El disco es efímero: cada reinicio o deploy borra el `.db` y la semilla idempotente lo recrea. El servicio se duerme tras ~15 min sin visitas.
- Si un paquete nativo nuevo necesita script de instalación, aprobarlo con `npm install-scripts approve <pkg>` (queda en `allowScripts` de `package.json`); si no, `npm ci` lo omite y falla en CI.

## Guardrails de Seguridad (Obligatorios)
- **SQL:** solo en `models/` y siempre parametrizado con `?`. Nunca armar una consulta pegando texto del usuario.
- **Rutas:** toda ruta de `/api` (salvo `/api/health` y el login) lleva `authenticate` + `authorize(rol)`
  y revisa **en la base** que el recurso sea del usuario (anti-IDOR, RN-09). Nunca confiar solo en el token (R-04, R-08).
- **Respuestas:** nunca devolver `passwordHash`. A un estudiante nunca se le envía `correctOption` ni `explanation`
  antes de responder. Las respuestas se arman con una lista de campos permitidos (R-09, R-10).
- **Middleware:** `helmet()` siempre activo; `express.json` con límite de tamaño tomado de una constante (R-05);
  rate limit en `/api/auth/*` en cuanto exista ese router (R-07).
- **Secretos:** nunca subir `.env`, claves ni contraseñas. Solo `.env.example` sin valores. El CI falla si hay un `.env` rastreado.
- **Menores:** solo datos ficticios en semillas, tests, ejemplos, logs y prompts.
- **Pruebas:** cualquier cambio en `routes/` o `middleware/` mantiene en verde `backend/tests/security.test.js`.
