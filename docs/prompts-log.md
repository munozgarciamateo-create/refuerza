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
  [ROL] Actúa como ingeniero full-stack senior en Node.js y Vue 3.
  [CONTEXTO] Lee @AGENTS.md, @docs/dominio.md y @docs/api.md. La carpeta ../medapp es la
  app de referencia: imita su estructura de carpetas y sus versiones de dependencias.
  [TAREA ATÓMICA] Propón el esqueleto: backend/package.json (scripts dev, start, test),
  backend/vitest.config.js, backend/src/app.js vacío que exporte app,
  backend/src/config.js, backend/.env.example, y frontend creado con Vite + Vue 3 +
  Pinia + Vue Router + Axios + Vitest.
  [RESTRICCIONES]
  - Estamos en plan mode: no crees archivos todavía.
  - CommonJS en el backend. Sin lógica de negocio todavía. Sin dependencias que MedApp
    no use (salvo que lo justifiques).
  - config.js debe fallar al arrancar si falta JWT_SECRET fuera de tests (no uses un
    secreto por defecto como MedApp).
  [VERIFICACIÓN] Lista los archivos a crear, las dependencias con versión y cómo
  compruebo que `npm test` corre (aunque haya 0 tests).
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

### Iteración 4 — Límite de intentos de login (HU-01a, R-07) · Área: desarrollo
- **Fecha / autor:** 2026-12-15 / Oscar Lopez
- **Herramienta y modo:** Claude Code — `/tdd` en modo Plan → Manual
- **Prompt usado** (completo; prompt de HU-01a, punto 5):
  ```
  /tdd HU-01a: login del backend (POST /auth/login y GET /auth/me) según docs/api.md
  §Autenticación y HU-01 de docs/dominio.md.

  [ROL] Ingeniero backend Node.js/Express enfocado en seguridad.

  [CONTEXTO] Respeta AGENTS.md (capas route → controller → service → model, constantes
  con nombre, Guardrails de Seguridad) y docs/security-plan.md. Ya existen
  authenticate/authorize (middleware/auth.js), config.js (JWT_SECRET y jwtExpiresIn en
  segundos), errors.js, validators.js, la tabla users con password_hash (bcrypt) y la
  semilla con docentes (email) y estudiantes (username).

  [TAREA ATÓMICA] Implementar SOLO el backend de HU-01:
  1. POST /auth/login: "login" es email (docente) o username (estudiante). 200 → {
     token, user }. 400 si faltan datos. 401 "Credenciales inválidas" con el MISMO
     mensaje y un tiempo parecido si el usuario no existe o la contraseña falla
     (comparar con bcrypt también contra un hash ficticio cuando no existe). El email se
     compara en minúsculas.
  2. JWT firmado con algorithm 'HS256', expiresIn = config.jwtExpiresIn, payload solo {
     sub, role }.
  3. GET /auth/me (authenticate) → { user }.
  4. El mapeo de User en models/ es una lista blanca: nunca passwordHash (R-10).
     Estudiante: id, role, displayName, username, courseId. Docente: id, role,
     displayName, email.
  5. R-07: límite de intentos en /auth/login con express-rate-limit (versión fija,
     revisa npm audit), constantes con nombre (por ejemplo 5 intentos cada 15 minutos),
     respuesta 429 { error: "Demasiados intentos. Espera unos minutos." }, y
     app.set('trust proxy', 1) para Render. En los tests, el límite no debe romper las
     otras pruebas.
  6. Pruebas: auth.test.js (flujo normal, credenciales malas, usuario inexistente, datos
     faltantes, email con mayúsculas, /auth/me con y sin token) y en security.test.js:
     R-07 (el intento 6 da 429), SE-01 sobre /auth/me real (token vencido o alterado →
     401), SE-03 sobre /auth/login real (' OR '1'='1 y <script> → 401 o 400, nunca 500)
     y R-10 (la respuesta nunca trae passwordHash).

  [RESTRICCIONES]
  - Modo plan primero. Fase Red: muéstrame que las pruebas fallan antes de implementar.
  - No hagas el frontend (es HU-01b). No crees registro (RN-01).
  - Solo datos ficticios de la semilla. No leas .env, no toques docs/prompts-log.md, no
    hagas commit ni push.
  - Actualiza docs/api.md si el contrato cambia, docs/security-plan.md (R-07 → Hecho) y
    la sección de dependencias de AGENTS.md si agregas express-rate-limit.
  - Aprovecha para quitar los "borrador" que quedan en docs/arquitectura.md (~130 y
    ~136) y docs/plan-pruebas.md.

  [VERIFICACIÓN] Archivos que cambian, cuántas pruebas fallaron en Red, y al final lint
  + tests + npm audit --audit-level=high de backend y frontend.
  ```
- **Resultado obtenido:** en el plan, la IA preguntó cómo contar los intentos. Si se cuentan solo
  **por IP**, en un colegio todos los celulares salen por la misma IP: con 5 fallos de unos pocos
  estudiantes, **toda el aula** quedaría sin poder entrar.
- **Qué se aceptó:** contar solo los intentos fallidos y por IP + cuenta.
- **Qué se corrigió y por qué:** nuestro prompt pedía un solo límite y no pensaba en el aula. Con
  solo IP + cuenta, alguien podría probar contraseñas en muchas cuentas distintas. Respondimos:
  ```
  Opción 1 (IP + login normalizado, solo fallos: 5 fallos cada 15 min) MÁS un segundo límite por IP,
  solo fallos, más amplio (por ejemplo 50 fallos cada 15 min), para que nadie pueda probar
  contraseñas en muchas cuentas distintas desde el mismo lugar. Las dos cifras como constantes con
  nombre. Pruebas: el 6.º fallo a la misma cuenta da 429; y muchos fallos a cuentas distintas desde
  la misma IP también terminan en 429; y un login correcto no cuenta como fallo.
  ```
- **Evidencia:** `backend/src/middleware/rateLimit.js`, pruebas R-07 en `backend/tests/security.test.js`,
  commit "feat(auth): login y /auth/me con límite de intentos (HU-01a, R-07)".
- **Regla agregada al contexto:** `docs/api.md` § Autenticación: "como máximo 5 por cuenta desde una
  misma IP (MAX_FAILED_LOGINS_PER_ACCOUNT) y 50 por IP sumando todas las cuentas
  (MAX_FAILED_LOGINS_PER_IP)".

### Iteración 5 — Sin internet se cerraba la sesión (HU-02b) · Área: pruebas
- **Fecha / autor:** 2026-12-15 / Oscar Lopez
- **Herramienta y modo:** Claude Code — Plan → Manual
- **Prompt usado** (completo; prompt de HU-02b, pantallas del estudiante):
  ```
  [ROL] Desarrollador frontend Vue 3 + Pinia, enfocado en celulares de gama baja.

  [CONTEXTO] Respeta AGENTS.md, docs/dominio.md (HU-02, RNF-03, RNF-04) y el estilo ya
  creado en src/styles/main.css. El backend de práctica ya existe: ver docs/api.md
  §Temas y §Práctica (GET /topics, POST /practice-sessions, GET
  /practice-sessions/:id/next, POST /practice-sessions/:id/answers, GET
  /practice-sessions/:id). Mira las pantallas 2 a 5 de
  docs/prototipo/version-mejorada.png. La sesión tiene un "total" real (puede ser menor
  a 6). Los niveles se muestran con palabras: 1 Básico, 2 Intermedio, 3 Avanzado.

  [TAREA ATÓMICA] HU-02b, solo las pantallas del estudiante:
  1. /temas (pantalla 2): "Hola, <displayName>", "¿Qué quieres practicar?", los temas
     agrupados por materia (Matemáticas, Lectura, Ciencias) y el aviso amarillo "Esta
     práctica no afecta tu nota." Si POST /practice-sessions responde 409 con sessionId,
     continúa esa sesión en vez de mostrar un error.
  2. /practica/:id (pantallas 3 y 4): "Pregunta N de TOTAL · Nivel <palabra>", una barra
     de progreso, el enunciado, las 4 opciones como botones grandes y "Responder"
     (desactivado hasta elegir). Después de responder: "✓ ¡Correcto!" o "✗ No es
     correcta", "Respuesta correcta: <letra>) <texto>", "Por qué:" con la explicación, y
     el botón "Siguiente pregunta". Si se equivocó, agrega la nota "Ahora intenta uno
     parecido para comprobar que entendiste." Al recargar la página, se retoma la misma
     pregunta (GET /next devuelve la pendiente).
  3. Resumen (pantalla 5), cuando la sesión termina: "X de TOTAL correctas", el
     porcentaje grande, "Nivel alcanzado: <palabra>" y los botones "Seguir practicando"
     (una sesión nueva del mismo tema) y "Volver a temas". NO inventes el texto "Te
     costó…" del prototipo, porque el backend no lo calcula: déjalo fuera.
  4. Un error 409 "Esta práctica ya terminó" lleva al resumen. Otros errores se muestran
     con un mensaje simple, sin detalles técnicos.
  5. Pruebas en frontend/tests/ con axios mockeado: la lista agrupada y el aviso, el 409
     que continúa la sesión, que no se puede responder sin elegir, la pantalla de
     resultado (correcto e incorrecto), el retomar al recargar y el resumen con el total
     real (por ejemplo 5 de 5).

  [RESTRICCIONES]
  - Modo plan primero, pruebas antes que el código. Sin librerías nuevas, sin imágenes.
  - Textos siempre con {{ }}, nunca v-html. Diseño para celular primero, texto de 16 px
    o más, botones de 48 px o más.
  - No toques el backend. No leas .env, no toques docs/prompts-log.md, no hagas commit
    ni push.
  - Actualiza docs/plan-pruebas.md con las pruebas nuevas del frontend.

  [VERIFICACIÓN] Archivos que cambian; lint + tests + build del frontend; tests del
  backend; npm audit --audit-level=high en los dos.
  ```
- **Resultado obtenido:** el plan no tocaba la guardia del router que la IA escribió en HU-01b. Esa
  guardia llama a `/auth/me` y, si falla **por cualquier motivo**, borra el token y manda al login.
  Con mala señal, el estudiante perdía la sesión en medio de la práctica.
- **Qué se aceptó:** el resto del plan de pantallas.
- **Qué se corrigió y por qué:** el error de red no es lo mismo que una sesión vencida, y nuestros
  usuarios tienen pocos megas y mala señal (RNF-03, Design Thinking). Prompt corregido:
  ```
  El plan está bien, con dos agregados:
  1. Arregla la guardia del router: solo cierra la sesión si /auth/me responde 401. Si falla por
  falta de internet o un error del servidor, NO borres el token: muestra "Sin conexión. Revisa tu
  internet e intenta de nuevo." con un botón "Reintentar". Agrega pruebas: 401 → login; error de
  red → se queda con el token y muestra el mensaje. Motivo: los estudiantes tienen pocos megas y
  mala señal (RNF-03, Informe de Design Thinking).
  2. Sí actualiza en docs/plan-pruebas.md los casos 25 a 37 que ya están hechos con HU-01 y HU-02a.
  Lo demás, igual.
  ```
- **Evidencia:** `frontend/tests/router.test.js` (401 → login; error de red → mensaje y token
  intacto). Probado a mano en el celular con modo avión.
- **Regla agregada al contexto:** `docs/qa-plan.md`, caso 60: "Que la mala señal no cierre la
  sesión: muestra «Sin conexión» con el botón «Reintentar»; solo una sesión vencida vuelve al inicio
  de sesión."
### Iteración 6 — `trust proxy` fijo en 1 (HU-01a) · Área: pipeline / despliegue
- **Fecha / autor:** 2026-12-15 / Julian Arduz
- **Herramienta y modo:** Claude Code — Plan → Manual
- **Prompt usado:** el mismo de HU-01a (iteración 4), que pedía `app.set('trust proxy', 1) para Render`.
- **Resultado obtenido:** la IA siguió el prompt y dejó `trust proxy` **fijo en 1**.
- **Qué se aceptó:** todo lo demás del plan.
- **Qué se corrigió y por qué:** el error estaba en nuestro prompt. Con `trust proxy` en 1 y **sin**
  proxy delante (en local o en Docker), cualquiera puede inventar su IP con la cabecera
  `X-Forwarded-For` y saltarse el límite de intentos. En Render sí hay un proxy, por eso allí vale 1.
  Prompt corregido:
  ```
  Todo el plan está bien, con un cambio: trust proxy no debe ser fijo. Léelo de una variable de
  entorno TRUST_PROXY_HOPS (número entero, por defecto 0 = sin proxy, validado en config.js como las
  otras variables). En render.yaml ponlo en 1 (Render tiene un proxy delante). En tests/setup.js
  ponlo en 1 para que las pruebas puedan usar X-Forwarded-For. Agrega una prueba: con
  TRUST_PROXY_HOPS = 0, cambiar X-Forwarded-For NO salta el límite de intentos. Documenta la variable
  en .env.example (sin valor real) y en docs/operaciones.md. Lo demás, igual.
  ```
- **Evidencia:** `backend/src/config.js` (`resolveTrustProxyHops`), `render.yaml`, prueba en
  `backend/tests/security.test.js`.
- **Regla agregada al contexto:** `docs/operaciones.md`: explicación de `TRUST_PROXY_HOPS` ("nunca
  pongas más que los proxies reales") y `.env.example`.

### Iteración 7 — Semgrep `rate_limit_control` (PR #19) · Área: pipeline
- **Fecha / autor:** 2026-12-15 / Julian Arduz
- **Herramienta y modo:** Claude Code — Manual
- **Prompt usado:**
  ```
  El job de Semgrep del CI falla por la regla
  ajinabraham.njsscan.good.good_ratelimiting.rate_limit_control en
  backend/src/middleware/rateLimit.js:4. Es informativa (categoría "good"): avisa que SÍ hay límite
  de intentos, igual que las reglas good_helmet_checks que ya excluimos. Agrega en
  .github/workflows/ci.yml un --exclude-rule con ese ID exacto, junto a los de helmet, y actualiza
  el comentario para que explique las dos. No cambies nada más. Agrega en docs/security-plan.md, en
  la sección de Semgrep o de controles, una línea que diga que esta regla se descartó como falso
  positivo y por qué.
  ```
- **Resultado obtenido:** el PR #19 (login) quedó en rojo por Semgrep, aunque el código estaba bien.
- **Qué se aceptó:** excluir esa regla por su ID exacto, con un comentario.
- **Qué se corrigió y por qué:** antes de excluirla **reprodujimos** el fallo con las mismas reglas,
  para estar seguros de que era un falso positivo y no un problema real. No apagamos Semgrep ni
  excluimos reglas parecidas: solo esa, por su nombre exacto.
- **Evidencia:** commit `26a637d` "ci: excluir regla informativa de Semgrep sobre rate limiting
  (falso positivo)"; el PR #19 pasa a verde.
- **Regla agregada al contexto:** `docs/security-plan.md` (la regla se descartó como falso positivo y
  se excluye por ID exacto) y defecto D-01 en `docs/qa-plan.md`.
### Iteración 8 — "Pregunta 5 de 6" (HU-02a) · Área: pruebas
- **Fecha / autor:** 2026-12-15 / Leandro Ayaviri
- **Herramienta y modo:** Claude Code — `/tdd` en modo Plan → Manual
- **Prompt usado** (completo; prompt de HU-02a, punto 4):
  ```
  /tdd HU-02a: backend de la práctica según docs/api.md (§Temas y §Práctica) y HU-02 de
  docs/dominio.md.

  [ROL] Ingeniero backend Node.js/Express enfocado en seguridad.

  [CONTEXTO] Respeta AGENTS.md (capas, constantes, Guardrails) y docs/security-plan.md.
  Ya existen el login (HU-01), authenticate/authorize, las tablas topics, exercises,
  practice_sessions y attempts (migrations.js, con UNIQUE(session_id, exercise_id) y el
  índice de una sola sesión en curso por estudiante) y la semilla. PRACTICE_SESSION_SIZE
  = 6. La adaptación de nivel (RN-07) es HU-04 y NO entra aquí: en esta HU el nivel de
  la sesión se mantiene igual de principio a fin.

  [TAREA ATÓMICA] Solo el backend de HU-02:
  1. GET /api/topics (autenticado): solo temas con al menos MIN_PUBLISHED_TO_PRACTICE
     ejercicios publicados.
  2. POST /api/practice-sessions (solo student): empieza una sesión en un tema. 409 con
     sessionId si ya tiene una en curso (RN-04).
  3. GET /api/practice-sessions/:id/next (solo student, dueño): devuelve la pregunta
     actual (objeto Question) SIN correctOption ni explanation (R-09, RN-05). Si ya hay
     una pregunta pendiente, devuelve la misma (no se puede saltar).
  4. POST /api/practice-sessions/:id/answers (solo student, dueño): valida que
     exerciseId sea la pregunta actual y que la sesión esté in_progress; guarda el
     intento y responde si acertó, la opción correcta y la explicación. Todo dentro de
     una transacción de better-sqlite3. Responder dos veces → 409, nunca 500 (RN-06). Al
     llegar a PRACTICE_SESSION_SIZE respuestas, la sesión pasa a completed con
     needsReinforcement (RN-08).
  5. GET /api/practice-sessions/:id (estudiante dueño) y GET
     /api/practice-sessions/mine.
  6. R-08 (anti-IDOR): cada ruta comprueba en la base que la sesión sea del estudiante
     del token; si no, 403. Un docente no puede responder (403).
  7. Los modelos arman Question, Session y Attempt con listas blancas (nunca SELECT *
     con spread).
  8. Pruebas: unitarias de services/ e integración de cada ruta, más en
     security.test.js: SE-02 real (un estudiante pide la sesión de otro → 403), R-09
     (las claves correctOption y explanation NO aparecen en /next ni en GET de la sesión
     antes de responder), responder una pregunta que no es la actual → 400 o 409, y la
     doble respuesta simultánea → una sola gana.

  [RESTRICCIONES]
  - Modo plan primero. Fase Red: muéstrame que las pruebas fallan y detente.
  - No hagas el frontend ni el panel del docente. Sin librerías nuevas.
  - Solo datos ficticios. No leas .env, no toques docs/prompts-log.md, no hagas commit
    ni push.
  - Actualiza docs/api.md (total = 6 en los ejemplos) y docs/security-plan.md (R-08 y
    R-09 en lo que se cubra).

  [VERIFICACIÓN] Archivos que cambian, cuántas pruebas fallan en Red, y al final lint +
  tests + npm audit --audit-level=high de backend y frontend.
  ```
- **Resultado obtenido:** la IA usó siempre el número fijo 6 (`PRACTICE_SESSION_SIZE`) como total.
  Si un tema tenía menos de 6 ejercicios publicados, la app mostraba "Pregunta 5 de 6" y la práctica
  no terminaba bien.
- **Qué se aceptó:** el resto del plan y de las pruebas en rojo.
- **Qué se corrigió y por qué:** el error venía de nuestro prompt, que suponía que siempre habría 6
  preguntas. Prompt corregido:
  ```
  Sigue con Green, con un cambio en el punto 4: el total de la sesión debe ser el número real de
  preguntas que el estudiante va a responder. Al crear la sesión, guarda total = mínimo entre
  PRACTICE_SESSION_SIZE y los ejercicios publicados del tema, y úsalo en Question.total,
  Session.total y para saber cuándo termina la sesión (RN-08). Así un tema con 5 ejercicios
  muestra "Pregunta 5 de 5". Agrega una prueba para ese caso. Lo demás, igual.
  ```
- **Evidencia:** columna `total_questions` y la prueba de un tema con 5 ejercicios ("5 de 5").
- **Regla agregada al contexto:** `docs/dominio.md` §3: "total_questions: mínimo entre
  PRACTICE_SESSION_SIZE y los ejercicios publicados del tema al crearla; no cambia después (RN-08)".

### Iteración 9 — Semgrep confundió constantes con secretos (HU-06/09) · Área: pipeline
- **Fecha / autor:** 2026-12-15 / Leandro Ayaviri
- **Herramienta y modo:** Claude Code — Manual
- **Prompt usado:**
  ```
  Semgrep falló en el CI con esto: [pega aquí]. Corrige el problema de verdad en el código (no lo
  excluyas salvo que sea un falso positivo claro y documentado como el de rate_limit_control). Si
  genera contraseñas temporales, usa crypto.randomInt o crypto.randomBytes, nunca Math.random.
  ```
- **Resultado obtenido:** en el PR #40, Semgrep marcó como posibles secretos escritos en el código
  dos constantes que no tenían ninguna contraseña: `TEMP_PASSWORD_ALPHABET` (las letras con las que se
  arma la contraseña temporal) y `USERNAME_TAKEN_MESSAGE` (un mensaje de error).
- **Qué se aceptó:** renombrarlas a `UNAMBIGUOUS_CHARACTERS` y `DUPLICATE_ACCOUNT_MESSAGE` en vez de
  excluir la regla, porque esa regla sí sirve para encontrar secretos de verdad.
- **Qué se corrigió y por qué:** **nuestro error:** mandamos el prompt con el marcador `[pega aquí]`
  sin pegar la salida del CI. La IA revisó el código por su cuenta y encontró los nombres que Semgrep
  confundía. Lección: pegar siempre la salida exacta del error.
- **Evidencia:** commit `7bcee7b` "fix(cuentas): renombrar constantes que Semgrep confundía con
  secretos"; el PR #40 pasa a verde.
- **Regla agregada al contexto:** `docs/dominio.md` §4: `UNAMBIGUOUS_CHARACTERS` ("caracteres de la
  contraseña temporal, sin los que se confunden al copiarla a mano").

### Iteración 10 — Tres sesiones de IA en paralelo (Sprint 2) · Área: desarrollo
- **Fecha / autor:** 2026-12-15 / Leandro Ayaviri
- **Herramienta y modo:** Claude Code — 3 sesiones a la vez, cada una en su carpeta (`git worktree`)
  y su rama: HU-04, HU-08 y HU-06/09.
- **Prompt usado** (al unir la HU-08 después de la HU-04):
  ```
  Trae los cambios de main con git fetch origin y git merge origin/main. Hay un conflicto en
  docs/plan-pruebas.md: conserva los casos de las dos historias (HU-04 y HU-08) y renumera si hace
  falta. Después corre todos los tests de backend y frontend y haz el commit.
  ```
  y al unir HU-06/09:
  ```
  Trae los cambios de main con git fetch origin y git merge origin/main. Hay conflicto en
  backend/src/routes/course.routes.js y quizá en docs: conserva las rutas y casos de las tres
  historias (HU-04, HU-08 y HU-06/09). Después corre todos los tests de backend y frontend y haz
  el commit.
  ```
- **Resultado obtenido:** cada sesión trabajó bien sola, pero ninguna sabía de las otras. Las tres
  tocaron los mismos archivos (`plan-pruebas.md`, `course.routes.js`, `api.md`, `constants.js`) y
  los PR #39 y #40 quedaron con conflictos en GitHub.
- **Qué se aceptó:** que la IA resolviera los conflictos conservando lo de todas las historias,
  con todas las pruebas en verde antes del commit.
- **Qué se corrigió y por qué:** **nuestro error:** subimos las ramas sin traer antes lo que ya se
  había unido a main. Desde ahí unimos **de a uno**: merge de una rama, y recién después la
  siguiente trae main, resuelve y corre todas las pruebas.
- **Evidencia:** commits `aaa140b` y `533cee3` (merge de main en cada rama); PR #39 y #40 en verde.
- **Regla agregada al contexto:** `AGENTS.md` § Comandos del Equipo: "Si se trabaja con varias
  sesiones de IA a la vez, cada una va en su rama; se unen a main de a una, y antes de subir una
  rama se trae main (git merge origin/main) y se corren todas las pruebas."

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