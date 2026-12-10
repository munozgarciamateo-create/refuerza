# AGENTS.md — Reglas del Proyecto LabReserva

Sistema de reservas de laboratorios universitarios (roles `student` y `lab_manager`,
flujo `pending → approved | rejected | cancelled`). Basado en la arquitectura de MedApp.

## Stack y Arquitectura
- Backend: Node.js + Express + better-sqlite3 (`backend/src/`), CommonJS.
- Frontend: Vue 3 + Vite + Pinia + Axios (`frontend/src/`).
- Tests: Vitest + Supertest (`backend/tests/`, `frontend/tests/`); SQLite `:memory:` en tests.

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
- Evitar condicionales negativas complejas; booleanos con prefijo claro (`esValido`, `tienePermiso`, `haySolape`).
- Prohibido mezclar SQL dentro de `controllers/` o `routes/`.
- Toda respuesta de error usa el formato único de `docs/api.md` (`{ error, details? }`).
- La API habla camelCase; la base de datos snake_case.

## Documentación de Referencia
- Antes de implementar o modificar endpoints, leer `docs/dominio.md` y `docs/api.md`.
- Si cambias un endpoint, actualiza `docs/api.md` en el mismo commit.
- Ante ambigüedad en los requisitos, preguntar antes de asumir.
- Errores de la IA y reglas nuevas derivadas: registrar en `docs/prompts-log.md`.

## Comandos del Equipo
- `/tdd <requisito>`: ciclo Red-Green-Refactor (`.claude/commands/tdd.md`).
- `/audit-sec`: auditoría OWASP API Top 10 sin editar archivos (`.claude/commands/audit-sec.md`).

## Comandos de Verificación
- Backend tests: `cd backend && npm test`
- Frontend tests: `cd frontend && npm test`
- Frontend build: `cd frontend && npm run build`
- Un cambio no está terminado hasta que estos tres pasan.

<!-- Parte 2: agregar aquí "## Guardrails de Seguridad" con los controles implementados. -->
<!-- Parte 3: agregar aquí "## Operación" (Docker, /health, CI). -->
