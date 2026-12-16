# Bitácora de Prompts — Refuerza

Registro de iteraciones **reales** con IA. Sirve a dos entregas:
- **Taller (Parte 1.4):** mínimo 5 iteraciones donde la IA se equivocó, con la regla agregada al contexto.
- **Proyecto Integrador:** mínimo **10 entradas significativas**, repartidas entre **desarrollo,
  pruebas y pipeline**, con: prompt usado, herramienta, resultado obtenido, qué se aceptó,
  qué se corrigió y por qué.

Reglas: no inventar entradas; nunca pegar datos reales de estudiantes, notas o familias, ni
claves o contraseñas, en un prompt.

> Las iteraciones 2 a 10 se redactaron con ayuda de IA a partir del historial real de Claude Code
> (prompts copiados tal cual) y las revisó y corrigió el equipo.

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

### Iteración 2 — Versión mínima de Node en `AGENTS.md` · Área: desarrollo
- **Fecha / autor:** 2026-12-10 / Augusto Guzman
- **Herramienta y modo:** Claude Code — Plan → Manual (la carpeta todavía se llamaba `labreserva`)
- **Prompt usado** (después de la iteración 1):
  ```
  Sí, actualicemos. En plan mode: propón actualizar vitest y vite a las versiones que eliminan las
  vulnerabilidades críticas y altas de npm audit, en backend y frontend. Indica qué cambia en los
  archivos de configuración, verifica que npm test, npm run build y npm audit --audit-level=high
  pasen, y agrega a AGENTS.md esta regla: "Las dependencias deben pasar npm audit
  --audit-level=high; no copiar versiones de MedApp con vulnerabilidades conocidas."
  ```
- **Resultado obtenido:** vitest 5 y jsdom 31 piden una versión mínima de Node. El plan actualizaba
  las dependencias, pero **no agregaba** a `AGENTS.md` la versión mínima de Node que habíamos pedido.
- **Qué se aceptó:** la actualización de vitest y vite y la regla de `npm audit`.
- **Qué se corrigió y por qué:** se lo pedimos de nuevo:
  ```
  Falta lo que pedí: en AGENTS.md, sección "Stack y Arquitectura", agrega la línea "- Node.js >=
  22.22 (exigido por vitest 5 y jsdom 31); CI y Docker deben usar Node 22.22+ o 24+." Muéstrame el
  plan actualizado.
  ```
  Pero **nuestra propia línea era imprecisa**: "24+" deja pasar versiones de Node 24 anteriores a
  la 24.15, que no sirven para jsdom 31. Revisando el plan lo dejamos exacto:
  ```
  1. Sí, cambia la línea a "Node.js 22.22.2+ o 24.15+ (exigido por jsdom 31 y vitest 5); CI y
  Docker deben usar una de esas versiones."
  2. Deja fsevents fuera de allowScripts.
  Luego haz commit con: chore: actualizar vitest 5 y vite 8 (audit high)
  ```
  Si `AGENTS.md` dice una versión equivocada, el CI, Docker y las próximas sesiones de IA usan esa
  versión equivocada.
- **Evidencia:** commit `0fab179` "chore: actualizar vitest 5 y vite 8 (audit high)";
  `git show 0fab179 -- AGENTS.md`.
- **Regla agregada al contexto:** `AGENTS.md` § Stack y Arquitectura: "Node.js 22.22.2+ o 24.15+
  (exigido por jsdom 31 y vitest 5); CI y Docker deben usar una de esas versiones."

### Iteración 3 — Avisos de Semgrep en el CI (S0-5) · Área: pipeline
- **Fecha / autor:** 2026-12-12 / Augusto Guzman
- **Herramienta y modo:** Claude Code — Plan → Manual
- **Prompt usado** (el pipeline lo había generado la IA con el prompt S0-5; al subirlo, Semgrep falló):
  ```
  Semgrep encontró 13 avisos en el CI. Propón cómo resolverlos:
  1) Problema real: fija actions/checkout y actions/setup-node por su SHA completo de 40 caracteres
  (obtenido con git ls-remote del repositorio oficial), dejando un comentario con la versión, por
  ejemplo # v7.
  2) Falsa alarma: los 6 avisos ajinabraham.njsscan.good.good_helmet_checks.* informan que helmet SÍ
  está activo. Exclúyelos en el comando de Semgrep con --exclude-rule, con un comentario en el YAML
  que explique por qué.
  3) Problema real: las contraseñas de la semilla ([contraseñas tapadas en esta bitácora]) no deben
  estar escritas en el código. Léelas de variables de entorno (SEED_TEACHER_PASSWORD y
  SEED_STUDENT_PASSWORD), documentadas en .env.example; si faltan y SEED_DEMO_DATA=true, el
  servidor no debe arrancar. Las pruebas deben seguir pasando sin escribir contraseñas literales
  en el código.
  Plan mode: no edites todavía. Al final verifica lint, tests, audit y build, y ejecuta Semgrep
  localmente si puedes.
  ```
- **Resultado obtenido:** el CI que generó la IA (commit `f0d5a1b`) usaba las acciones de GitHub por
  etiqueta (`@v7`) y la semilla tenía las contraseñas de la demo escritas en el código. Semgrep marcó
  13 avisos y el CI quedó en rojo.
- **Qué se aceptó:** el plan de la IA para los tres puntos.
- **Qué se corrigió y por qué:** separamos los avisos reales de las falsas alarmas **antes** de pedir
  el cambio. Una etiqueta como `@v7` puede cambiar por detrás, y un SHA no. Una contraseña escrita en
  el código queda para siempre en el historial de Git, aunque sea de la demo.
- **Evidencia:** commit `40c7494` "fix(ci): resolver avisos de Semgrep (acciones por SHA, helmet,
  contraseñas semilla)"; el CI vuelve a verde.
- **Regla agregada al contexto:** `AGENTS.md` § Operación: "Las acciones de GitHub se fijan por SHA
  (Semgrep lo exige)." y § Guardrails: "Secretos: nunca subir .env, claves ni contraseñas."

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