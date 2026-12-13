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

## Documentación de Referencia
- Antes de implementar o modificar endpoints, leer `docs/dominio.md` y `docs/api.md`.
- Si cambias un endpoint, actualiza `docs/api.md` en el mismo commit.
- Ante ambigüedad en los requisitos, preguntar antes de asumir.
- Errores de la IA y reglas nuevas derivadas: registrar en `docs/prompts-log.md`.

## Comandos del Equipo
- `/tdd <requisito>`: ciclo Red-Green-Refactor (`.claude/commands/tdd.md`).
- `/audit-sec`: auditoría OWASP API Top 10 sin editar archivos (`.claude/commands/audit-sec.md`).

## Comandos de Verificación
- Lint: `cd backend && npm run lint` y `cd frontend && npm run lint`
- Backend tests: `cd backend && npm test`
- Frontend tests: `cd frontend && npm test`
- Frontend build: `cd frontend && npm run build`
- Auditoría: `cd backend && npm audit --audit-level=high` y `cd frontend && npm audit --audit-level=high`
- Un cambio no está terminado hasta que todos estos pasan.

<!-- Parte 2: agregar aquí "## Guardrails de Seguridad" con los controles implementados. -->
<!-- Parte 3: agregar aquí "## Operación" (Docker, /health, CI, despliegue). -->
<!-- CI ya existe: `.github/workflows/ci.yml` (lint, tests, audit, build y Semgrep en cada push y PR). -->
- Si un paquete nativo nuevo necesita script de instalación, aprobarlo con `npm install-scripts approve <pkg>` (queda en `allowScripts` de `package.json`); si no, `npm ci` lo omite y falla en CI.
