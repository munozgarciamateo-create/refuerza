# Plan de Pruebas de Calidad — Refuerza

Proyecto: **Refuerza — Práctica personalizada para colegios de secundaria**
Versión del plan: **0.1** (borrador, Sprint 0)
Última actualización: **2026-12-11**

Stack: Vue 3 + Vite + Pinia (frontend) · Node.js + Express + SQLite / better-sqlite3 (backend) ·
Vitest + Supertest + @vue/test-utils + jsdom (testing) · GitHub Actions + Docker (devops).

Documentos relacionados: `docs/dominio.md` (reglas RN-01 a RN-11, historias HU-01 a HU-08),
`docs/api.md` (contrato y códigos de respuesta), `AGENTS.md` (comandos de verificación).

---

## 1. Objetivo

Definir la estrategia de aseguramiento de calidad de Refuerza: los niveles de prueba, qué se
prueba en cada uno y con qué herramienta. El plan sirve como guía para comprobar que el flujo
principal (el estudiante practica un tema y recibe retroalimentación inmediata → el docente ve
quién necesita refuerzo) funciona de extremo a extremo, con control de acceso por rol y
protegiendo los datos de estudiantes menores de edad.

Objetivos medibles:

| ID | Objetivo | Cómo se comprueba |
|----|----------|-------------------|
| OBJ-01 | Cada regla de negocio de `docs/dominio.md` (RN-01 a RN-11) tiene al menos una prueba automatizada | Referencia `RN-xx` en el nombre del test |
| OBJ-02 | Cada endpoint de `docs/api.md` tiene una prueba por cada código de estado documentado (200/201, 400, 401, 403, 404, 409) | Pruebas de integración con Supertest |
| OBJ-03 | Los valores límite se prueban en el borde exacto y a ambos lados (ej. 60 % de aciertos no necesita refuerzo, 59,5 % sí; 0 respuestas no da `NaN`) | Pruebas unitarias de `utils/` y `services/` |
| OBJ-04 | Ninguna respuesta al estudiante incluye `correctOption` ni `explanation` antes de que responda | Prueba de integración de `GET /practice-sessions/:id/next` |
| OBJ-05 | Ningún usuario accede a recursos ajenos: un estudiante no ve sesiones de otro y un docente no ve cursos ajenos (anti-IDOR) | Pruebas de integración y `security.test.js` (SE-02) |
| OBJ-06 | Ninguna respuesta de error expone stack, SQL ni `password_hash` | Pruebas del middleware de errores |
| OBJ-07 | Las suites de backend y frontend pasan al 100 % y el build compila en cada push y pull request | Pipeline CI (`.github/workflows/ci.yml`) |

## 2. Alcance

### Dentro del alcance

- **Base de datos** (`backend/src/db/`): migraciones, restricciones (CHECK, FOREIGN KEY, UNIQUE),
  semilla ficticia idempotente controlada por `SEED_DEMO_DATA`.
- **Reglas y utilidades** (`backend/src/utils/`): constantes, errores de negocio, validadores de
  ejercicio (RN-02), respuesta (RN-06), usuario (RN-01), porcentaje de aciertos y umbral de refuerzo (RN-08).
- **Autenticación y autorización**: JWT (solo HS256, expiración), control de acceso por rol
  (`teacher` / `student`), login por email o `username` (HU-01). No existe registro público.
- **Práctica** (HU-02): iniciar sesión de práctica (RN-04), siguiente pregunta (RN-05), responder
  con retroalimentación inmediata (RN-06), cierre de la sesión y cálculo de refuerzo (RN-08).
- **Panel del docente** (HU-03): progreso por curso y tema, alerta "necesita refuerzo", anti-IDOR (RN-09).
- **Comportamiento de la API**: códigos HTTP, formato único de error `{ error, details? }`,
  `GET /api/health` con verificación real de SQLite, cabeceras de seguridad (helmet) y CORS.
- **Frontend**: vistas de Login, temas, práctica, resumen y panel docente; stores de Pinia;
  cliente Axios (`services/api.js`); protección de rutas por rol.
- **Seguridad**: pruebas SE-01 a SE-03 de la Parte 2 del taller (token manipulado o expirado, IDOR/RBAC, SQLi y XSS).
- **Requisitos no funcionales verificables**: accesibilidad básica (RNF-04) y tamaño de las
  respuestas para conexiones lentas (RNF-03).
- **DevOps**: pipeline CI (tests, lint, `npm audit`, SAST) y despliegue automático.

### Fuera del alcance

- Dificultad adaptativa por rachas (RN-07, HU-04): entra en el alcance en el Sprint 2, cuando se implemente con `/tdd`.
- Creación de ejercicios y de cuentas de estudiantes (HU-05, HU-06), progreso del estudiante (HU-07)
  y observaciones cifradas (HU-08): planificadas para sprints posteriores.
- Pruebas de rendimiento y estrés a escala (aplicación académica con SQLite).
- Pruebas de penetración completas y cumplimiento normativo formal de protección de datos.
- Compatibilidad con navegadores antiguos (se valida en navegadores modernos de escritorio y móvil).
- Pruebas con datos reales de estudiantes: **todas las pruebas usan solo datos ficticios** (`AGENTS.md`, Privacidad de Menores).

<!-- Pendiente: 3. Componentes bajo prueba, y secciones 5 a 13 (herramientas, matriz de casos,
cobertura, criterios de entrada y salida, gestión de defectos, entornos, CI/CD, riesgos, roles). -->

## 4. Estrategia de pruebas

Se aplican los siguientes niveles, de menor a mayor alcance. Estado: **Hecho** = existe y pasa;
**Sprint 1 / Parte 2 / Parte 3** = cuándo se incorpora.

### 4.1 Pruebas unitarias

Prueban funciones aisladas, sin servidor HTTP. La base de datos es SQLite `:memory:`, creada
de cero en cada prueba.

- **Backend — utilidades** (Hecho): `validators.test.js`, `errors.test.js`, `config.test.js`.
  Cubren límites exactos: `chosenOption` −1, 0, 3 y 4; textos de 9, 10, 500 y 501 caracteres;
  opciones repetidas; porcentaje con 0 respuestas; umbral de refuerzo en 60 % y 59,5 %.
- **Backend — base de datos** (Hecho): `db.test.js`. Tablas, migraciones re-ejecutables, semilla
  idempotente, contraseñas con bcrypt y cada restricción (CHECK, FOREIGN KEY, UNIQUE, una sola
  sesión `in_progress` por tema).
- **Backend — servicios** (Sprint 1): `auth.service`, `practice.service`, `progress.service`,
  con un caso por regla RN y por caso borde de `docs/dominio.md`.
- **Frontend — stores de Pinia** (Sprint 1): `auth`, `practice` y `teacher`, con el cliente `api` simulado (mock).

### 4.2 Pruebas de integración (API)

Prueban la cadena completa ruta → middleware → controlador → servicio → modelo → SQLite con
**Supertest** sobre la app Express, base `:memory:` y la semilla ficticia (`tests/setup.js` fija
`DB_FILE=':memory:'`, un `JWT_SECRET` de prueba y `SEED_DEMO_DATA=true`).

- **Middleware y salud** (Hecho): `auth.middleware.test.js` (sin token, token manipulado, otro
  secreto, `alg: none`, expirado, rol incorrecto), `error.middleware.test.js` (400/403/404/409/500,
  JSON mal formado, logs sin body ni tokens) y `health.test.js` (200, 503 si SQLite falla, helmet, CORS).
- **Endpoints del Sprint 1** (Sprint 1): `/auth`, `/topics`, `/practice-sessions` y `/courses`,
  al menos una prueba por cada código de estado de la tabla de errores de `docs/api.md`, más
  las verificaciones de OBJ-04 y OBJ-05.
- **Frontend** (Sprint 1): store integrado con el cliente Axios y su interceptor (un 401 limpia la sesión).

### 4.3 Pruebas de componentes y rutas (frontend)

Con **@vue/test-utils + jsdom** (Sprint 1):

- Componente de pregunta: la retroalimentación aparece **solo después** de responder.
- Resumen de la sesión: aciertos, porcentaje y nivel alcanzado.
- Tabla del panel docente: "necesita refuerzo" primero y el estado indicado con texto, no solo con color.
- Router: guardas por rol (`student` → temas, `teacher` → panel; sin sesión → login).

### 4.4 Desarrollo guiado por pruebas (TDD)

Las reglas nuevas se implementan con el comando `/tdd` (`.claude/commands/tdd.md`): primero los
tests, que deben **fallar** (fase Red), luego el código mínimo (Green) y por último el refactor.
Primera aplicación: **RN-07, dificultad adaptativa** (Parte 2 del taller). La salida de la fase
Red se guarda como evidencia.

### 4.5 Pruebas de seguridad

- **Automatizadas** (Parte 2): `backend/tests/security.test.js` con SE-01 (token expirado o
  manipulado → 401), SE-02 (IDOR/RBAC: recurso de otro estudiante o curso ajeno → 403) y SE-03
  (payloads de SQLi y XSS rechazados o neutralizados, sin error 500).
- **Análisis estático y de dependencias** (Sprint 0, en el pipeline): `npm audit --audit-level=high`,
  ESLint y SAST con Semgrep.
- **Auditoría asistida** (Parte 2): `/audit-sec` (OWASP API Top 10), con revisión manual de cada
  hallazgo para descartar falsos positivos.

### 4.6 Pruebas E2E (propuestas)

- **Playwright** (pendiente de decidir): flujo completo en el navegador — el estudiante inicia
  sesión → practica 10 preguntas → ve su resumen → el docente ve su estado en el panel.

### 4.7 Pruebas manuales

- **Humo (smoke)**: después de cada despliegue, `GET /api/health` = 200 y login con un usuario de la semilla.
- **Exploratorias**: intentos de saltar o repetir preguntas, navegación entre roles, mensajes de error.
- **Accesibilidad y conectividad** (RNF-03, RNF-04): uso con teclado, texto legible en un celular
  y uso con la red limitada a 3G desde las herramientas del navegador.

### 4.8 Pruebas de aceptación

- Cada historia de usuario se acepta contra sus criterios **Dado / Cuando / Entonces** de
  `docs/dominio.md` §7, en la revisión del sprint.

### 4.9 Ejecución

| Qué | Comando |
|-----|---------|
| Pruebas del backend | `cd backend && npm test` |
| Pruebas del frontend | `cd frontend && npm test` |
| Build del frontend | `cd frontend && npm run build` |
| Auditoría de dependencias | `npm audit --audit-level=high` (en `backend/` y `frontend/`) |
| Todo, automáticamente | Pipeline CI en cada push y pull request a `main` |
