# Bitácora de Prompts — Refuerza

Registro de iteraciones **reales** con IA. Sirve a dos entregas:
- **Taller (Parte 1.4):** mínimo 5 iteraciones donde la IA se equivocó, con la regla agregada al contexto.
- **Proyecto Integrador:** mínimo **10 entradas significativas**, repartidas entre **desarrollo,
  pruebas y pipeline**, con: prompt usado, herramienta, resultado obtenido, qué se aceptó,
  qué se corrigió y por qué.

Reglas: no inventar entradas; nunca pegar datos reales de estudiantes, notas o familias, ni
claves o contraseñas, en un prompt.

> Herramienta principal: Claude Code (equivalente a OpenCode en la guía del taller; ver
> `GUIA-CLAUDE-CODE.md`). `AGENTS.md` = reglas del proyecto; `CLAUDE.md` lo importa con `@AGENTS.md`.
> Nota: hasta la iteración 2 el dominio se llamaba LabReserva; el equipo lo cambió a Refuerza
> para alinearlo con el Proyecto Integrador (línea 2).

## Plantilla

### Iteración N — <módulo / archivo> · Área: desarrollo | pruebas | pipeline
- **Fecha / autor:**
- **Herramienta y modo:** Claude Code — Plan / Manual / (otra herramienta si aplica)
- **Prompt usado:**
  ```
  (pegar el prompt exacto)
  ```
- **Resultado obtenido:** (qué propuso o generó la IA)
- **Qué se aceptó:**
- **Qué se corrigió y por qué:** (capa ignorada, SQL en controller, número mágico, regla inventada, test que no fallaba en Red, vulnerabilidad, dato sensible expuesto, etc.)
- **Evidencia:** (archivo:línea, salida de `npm test` / `npm audit`, fragmento de `git diff`, commit)
- **Regla agregada al contexto:** (archivo — texto exacto agregado a `AGENTS.md`, `docs/api.md` o `docs/dominio.md`)

---

### Iteración 1 — Esqueleto M0 (`backend/package.json`, `frontend/package.json`) · Área: desarrollo
- **Fecha / autor:** 2026-12-10 / equipo
- **Herramienta y modo:** Claude Code — Plan → Manual
- **Prompt usado:**
  ```
  [TAREA ATÓMICA] Propón el esqueleto ... La carpeta ../medapp es la app de referencia:
  imita su estructura de carpetas y sus versiones de dependencias.
  ```
- **Resultado obtenido:** esqueleto de backend y frontend con las versiones de MedApp (`vitest ^2.1.1`, `vite ^5.4.7`).
- **Qué se aceptó:** la estructura de carpetas, los scripts y `config.js` sin secreto JWT por defecto.
- **Qué se corrigió y por qué:** la IA copió de MedApp las versiones de las herramientas de desarrollo sin auditarlas. El commit M0 (`aa07b35`) salió con 2 vulnerabilidades críticas (`vitest`, `tinypool`) y 1 alta (`vite`) en cada paquete.
- **Evidencia:** `npm audit` → "11 vulnerabilities (8 moderate, 1 high, 2 critical)" en `frontend/`; el mismo resultado de crítica y alta en `backend/`.
- **Prompt corregido:**
  ```
  Actualiza vitest y vite a las versiones que eliminan las vulnerabilidades críticas y altas
  de npm audit, en backend y frontend. Verifica que npm test, npm run build y
  npm audit --audit-level=high pasen.
  ```
- **Regla agregada al contexto:** `AGENTS.md` § Dependencias: "Las dependencias deben pasar `npm audit --audit-level=high`; no copiar versiones de MedApp con vulnerabilidades conocidas." También se añadió la auditoría a § Comandos de Verificación y la versión mínima de Node a § Stack y Arquitectura.
- **Resultado tras la corrección:** vitest 5.1.2, vite 8.4.2, @vitejs/plugin-vue 6.1.1 y jsdom 31.1.0; `npm audit --audit-level=high` termina con código 0 en los dos paquetes (commit `0fab179`).

### Iteración 2 — Actualización de dependencias (`AGENTS.md`) · Área: desarrollo
*(Completar: la IA omitió la línea de la versión mínima de Node que se le pidió agregar a AGENTS.md; al corregirla la dejó imprecisa ("24+") hasta que se fijó "22.22.2+ o 24.15+".)*

### Iteración 3 — Avisos de Semgrep en CI (S0-5) · Área: seguridad / CI
- **Problema:** el job Semgrep falló con 13 avisos: acciones de GitHub sin fijar a SHA, 6 reglas `ajinabraham.njsscan.good.good_helmet_checks.*` y contraseñas de la semilla (`seed-data.js`) escritas en el código.
- **Corrección:** `actions/checkout` y `actions/setup-node` fijados por SHA de 40 caracteres (`git ls-remote` del repo oficial) con un comentario `# vX.Y.Z`. Las reglas `good_*` de helmet se excluyen por ID exacto: informan que helmet **sí** está activo, no son vulnerabilidades. Las contraseñas de la semilla se leen de `SEED_TEACHER_PASSWORD` / `SEED_STUDENT_PASSWORD` y el servidor no arranca si faltan con `SEED_DEMO_DATA=true`. Los tests las generan al azar en `tests/setup.js`.
- **Reglas nuevas:** (1) nunca escribir credenciales literales en el código, ni siquiera las de la demo ni en los tests. (2) Las acciones de terceros en CI se fijan por SHA, no por etiqueta. (3) Antes de corregir un aviso SAST se verifica si es un falso positivo; se excluye por ID exacto y con un comentario que explique por qué.
### Iteración 4 —
### Iteración 5 —
### Iteración 6 —
### Iteración 7 —
### Iteración 8 —
### Iteración 9 —
### Iteración 10 —

## Errores típicos a vigilar (para revisar cada respuesta)
- SQL dentro de `controllers/` o validación de negocio en `routes/`.
- `req`/`res` importados en `services/`.
- Números sueltos (`10`, `60`, `3`, `4`) en vez de constantes.
- **Filtrar `correctOption` o `explanation`** en `GET /next` o en cualquier respuesta al estudiante antes de responder.
- Permitir responder dos veces o "saltar" una pregunta pidiendo `/next` de nuevo.
- Docente que ve estudiantes de otro curso (IDOR).
- Devolver `password_hash`, guardar datos de menores que no hacen falta o registrar respuestas en los logs.
- Calcular mal el umbral: 60 % exacto **no** necesita refuerzo.
- Respuestas en snake_case o con formato de error distinto al de `docs/api.md`.
- Endpoints o campos inventados que no están en el contrato.
- Tests con datos o fechas fijas que dejan de pasar con el tiempo.
