# Plan de seguridad — Refuerza

Este documento dice qué puede salir mal en Refuerza en cuanto a seguridad, qué tan grave sería
y qué vamos a hacer con cada riesgo. Lo usan el equipo y los docentes para saber qué está
protegido hoy y qué falta. Sale de la auditoría de seguridad del proyecto (`/audit-sec`) y se
actualiza cada vez que cerramos un riesgo. Todos los ejemplos usan datos ficticios.

**Palabras que vas a ver:**
- **Token (JWT):** el "pase" que recibe cada usuario al iniciar sesión y que muestra en cada petición.
- **IDOR:** cambiar un número en la dirección (por ejemplo, el id de un curso) para ver datos de otra persona.
- **XSS:** meter código escondido en un texto para que se ejecute en la pantalla de otro usuario.
- **Fuerza bruta:** probar miles de contraseñas hasta acertar.

## Matriz de riesgos

**Cómo elegimos el nivel** (según la probabilidad y el impacto que dio la auditoría): **Crítico** = las dos altas, o hay datos de menores expuestos · **Alto** = una de las dos alta · **Medio** = las dos medias · **Bajo** = una baja y ninguna alta.

| ID | Riesgo (en palabras simples) | Nivel | Decisión | Qué hacemos | Cuándo | Estado |
|---|---|---|---|---|---|---|
| R-01 | La clave secreta que firma los tokens puede ser corta y fácil de adivinar. Con ella, alguien podría fabricar un pase de docente (#1, `backend/src/config.js:48`) | Alto | Mitigar | El servidor no arranca si la clave es más corta que un largo mínimo, guardado como constante con nombre en `constants.js`. En Render la plataforma ya genera la clave | Ya hecho | Hecho |
| R-02 | Las contraseñas de las cuentas de la demo pública no tienen largo mínimo (#2, `backend/src/config.js:29-30`) | Medio | Mitigar | Aplicar `MIN_PASSWORD_LENGTH` en `resolveSeedPasswords`. Si alguna es más corta, el servidor no arranca | Ya hecho | Hecho |
| R-03 | Si se configura mal, el token puede durar demasiado, por ejemplo un año (#3, `backend/src/config.js:49`) | Bajo | Mitigar | Poner un máximo de 2 horas (RNF-01) y rechazar valores mayores | Ya hecho | Hecho |
| R-04 | El servidor cree lo que dice el token sin revisar la base de datos. Si un estudiante cambia de curso, su pase sigue valiendo hasta que vence (#4, `backend/src/middleware/auth.js:42`) | Bajo | Aceptar | Lo aceptamos porque el token dura como máximo 2 horas (R-03), así que el problema se corrige solo en poco tiempo, y revisar la base en cada petición haría todo más lento. **Condición:** la pertenencia a un curso (RN-09) siempre se revisa en la base, nunca en el token | — | Aceptado |
| R-05 | Los mensajes que llegan al servidor pueden ser muy grandes (hasta 100 KB, cuando 5 KB basta). Además, algunos errores del usuario (4xx) salen como "error del servidor" (500) (#5 `backend/src/app.js:14`, #6 `backend/src/middleware/error.js:40-46`) | Bajo | Mitigar | Fijar un tamaño máximo con una constante y responder esos errores con su código correcto (por ejemplo, 413) y un mensaje genérico | Ya hecho | Hecho |
| R-06 | La respuesta de "conflicto" (409) copia tal cual los datos extra que recibe. En el futuro podría mostrar datos internos de una sesión (#7, `backend/src/middleware/error.js:21-22`) | Bajo | Mitigar | Dejar pasar solo los campos de una lista de permitidos (hoy, solo `sessionId`) | Ya hecho | Hecho |
| R-07 | Alguien puede adivinar contraseñas probando sin límite de intentos, y los usuarios de la demo son públicos (#8, #9, sospecha (b)7) | Crítico | Mitigar | **Hecho (HU-01a):** `express-rate-limit` en `POST /api/auth/login` con dos límites que solo cuentan fallos: `MAX_FAILED_LOGINS_PER_ACCOUNT` (5) por IP + cuenta y `MAX_FAILED_LOGINS_PER_IP` (50) por IP, cada 15 min; responde 429 "Demasiados intentos. Espera unos minutos.". Así un aula que sale por una sola IP puede entrar, pero nadie prueba muchas claves ni muchas cuentas. La IP real sale de `TRUST_PROXY_HOPS` (1 en `render.yaml`, 0 por defecto; un valor no válido impide arrancar). Mismo mensaje "Credenciales inválidas" y comparación con bcrypt también contra un hash ficticio si el usuario no existe. Emails sin distinguir mayúsculas (`backend/src/middleware/rateLimit.js`, `backend/src/services/auth.service.js`) | Sprint 1 | Hecho |
| R-08 | Alguien puede ver datos de otro estudiante o de un curso ajeno cambiando un número en la dirección (IDOR, RN-09; sospechas (b)1, 2 y 3) | Crítico | Mitigar | Cada ruta revisa en la base el rol **y** quién es el dueño. El docente solo ve sus cursos y el estudiante solo sus sesiones. Las rutas de docente llevan `authorize('teacher')`. **Hecho para el estudiante (HU-02a):** `findOwnedSession` es la única entrada a una sesión por id y compara en la base el dueño con el usuario del token; otro estudiante o un docente reciben 403 (`backend/src/services/practice.service.js`, `backend/src/routes/practiceSession.routes.js`). **Hecho para el docente (HU-03a):** `findOwnedCourse` es la única entrada a un curso por id y `findStudentOfCourse` comprueba en la base que el estudiante sea de ese curso; curso o estudiante ajeno, o rol estudiante, reciben 403 (`backend/src/services/course.service.js`, `backend/src/routes/course.routes.js`). **También al escribir (HU-06, HU-09):** crear una cuenta o reiniciar una contraseña pasa por esas mismas comprobaciones, y un 403 no cambia nada en la base (`backend/src/services/student.service.js`). Las observaciones (HU-08) usan la misma puerta, `findOwnedStudent`, al leer y al escribir. **Ejercicios (HU-05):** `findOwnedExercise` es la única entrada a un ejercicio por id y compara en la base el autor con el docente del token; uno ajeno da 403 y no cambia (`backend/src/services/exercise.service.js`) | Sprint 1 | Hecho |
| R-09 | El estudiante podría ver la respuesta correcta o la explicación antes de responder, o saltarse o repetir preguntas (RN-05, RN-06; sospechas (b)4 y 5) | Alto | Mitigar | Armar la pregunta solo con una lista de campos permitidos, sin `correctOption` ni `explanation`. Aceptar respuesta solo para la pregunta pendiente, y una sola vez. **Hecho (HU-02a):** la consulta de la pregunta ni siquiera lee la respuesta (`backend/src/models/exercise.model.js`); `/next` repite la pregunta pendiente; responder corre en una transacción y una segunda respuesta da 409, también si salta `UNIQUE(session_id, exercise_id)` (`backend/src/services/practice.service.js`). Lo comprueban las pruebas `R-09` de `security.test.js` y las de `practice.test.js` | Sprint 1 | Hecho |
| R-10 | La API podría mostrar la contraseña cifrada (`passwordHash`) o más datos de menores de los necesarios (RN-10; sospechas (b)6 y 8) | Alto | Mitigar | Devolver los usuarios solo con una lista de campos permitidos. El panel del docente muestra de cada estudiante solo `id` y `displayName`. El token lleva solo `{ sub, role }`. **Hecho (HU-01a):** login y `/auth/me` ya usan la lista blanca de `backend/src/models/user.model.js` y el token lleva solo `{ sub, role }`; **Hecho en el panel del docente (HU-03a):** las consultas de estudiantes no leen `username` ni `password_hash` (`backend/src/models/user.model.js`) y el detalle de prácticas sale de una lista blanca, sin preguntas ni respuestas (`backend/src/services/course.service.js`). **Al crear cuentas (HU-06)** se devuelve el objeto `User` de la lista blanca, sin contraseña ni hash, y se rechaza un apellido completo | Sprint 1 | Hecho |
| R-11 | Ataques XSS en las pantallas Vue a través del enunciado, las opciones, la explicación o el nombre (sospecha (b)9) | Medio | Mitigar | Mostrar esos textos siempre con `{{ }}` y nunca con `v-html`. **Hecho en el inicio de sesión (HU-01b):** la regla de lint `vue/no-v-html` es `error` (`frontend/eslint.config.js`); el token va en `sessionStorage` y no en `localStorage` (en un celular prestado se borra al cerrar la pestaña) y solo se guarda el token, no el nombre del estudiante; un 401 con sesión la borra y vuelve al login (`frontend/src/services/api.js`, `frontend/src/stores/auth.js`); la vista muestra solo los mensajes 401/429 del servidor y como texto (`LoginView.test.js`). Las observaciones del docente (HU-08) también salen solo con `{{ }}` (`StudentObservations.test.js`). **En las pantallas de HU-06 y HU-09** el nombre y la contraseña temporal también salen como texto (`CreateStudentView.test.js`). **En la práctica y el panel:** el enunciado y las opciones (`PracticeView.test.js`) y los nombres (`CourseProgressView.test.js`, `StudentPracticesView.test.js`) salen como texto. La explicación también usa `{{ }}`, pero no tiene una prueba propia con HTML: la cuida la regla de lint, que corre en el CI | Sprint 1 | Hecho |
| R-12 | Subir contraseñas o claves a GitHub | Alto | Mitigar | **Ya hecho:** las contraseñas vienen del entorno (`backend/src/db/seed-data.js:2`), `.env.example` no trae valores y `.gitignore` excluye los `.env`. Render genera `JWT_SECRET` y las contraseñas de la demo se cargan a mano en su panel (`render.yaml`). La URL de despliegue es un secreto de GitHub | Ya hecho | Hecho |
| R-13 | Quien consiga una copia de la base de datos podría leer las observaciones privadas del docente sobre un menor (RN-10, HU-08) | Crítico | Mitigar | Cada observación se cifra con AES-256-GCM (módulo `crypto` de Node) y un IV aleatorio por registro (`backend/src/utils/encryption.js`). La clave, `OBSERVATIONS_ENCRYPTION_KEY`, viene del entorno y nunca está en la base ni en el código; si falta o no mide 32 bytes, el servidor no arranca (`backend/src/config.js`). Cada registro queda atado a su estudiante y a su autor: si se altera o se copia a otro estudiante, no se descifra y la API responde un 500 genérico. La API devuelve solo `id`, `text` y `createdAt`, y solo a quien la escribió (`backend/src/services/observation.service.js`). Lo comprueban `security.test.js`, `observations.test.js`, `encryption.test.js` y `config.test.js`. **Límites:** no protege si alguien consigue también la clave, y perder o cambiar la clave deja ilegible lo ya guardado | Sprint 3 | Hecho |
| R-14 | Al reiniciar una contraseña, la temporal podría quedar a la vista de otros, o alguien con la sesión de un docente podría reiniciar muchas cuentas seguidas (HU-09) | Alto | Mitigar | La genera el servidor con azar criptográfico (`crypto.randomInt`), se devuelve una sola vez con `Cache-Control: no-store` y en la base queda solo el hash bcrypt. La pantalla pide confirmar y la guarda solo en memoria, nunca en el navegador ni en la dirección. Límite de `MAX_PASSWORD_RESETS_PER_TEACHER` (10) reinicios por docente cada 15 min, también los fallidos; cambiar de IP no lo esquiva (`backend/src/services/student.service.js`, `backend/src/middleware/rateLimit.js`, `frontend/src/components/ResetPassword.vue`). **Límite conocido:** un token ya emitido vale hasta 2 horas después del reinicio (R-04), y no se obliga al estudiante a cambiar la temporal. Lo comprueban las pruebas `R-14` de `security.test.js`, `students.test.js` y `StudentPracticesView.test.js` | Sprint 2 | Hecho |

> **Nota:** la sospecha (b)10 de la auditoría habla del CORS (qué páginas pueden llamar a la API): si
> falta `FRONTEND_URL`, el valor por defecto es `localhost` (`backend/src/config.js:51`). Es inofensivo
> porque en producción el frontend se sirve desde el mismo dominio. Queda para verificar, no
> como riesgo.

## Controles que ya funcionan

La auditoría confirmó en el código que estas protecciones ya están bien hechas:

- **El algoritmo del token es fijo (HS256)**, así que se rechazan tokens falsos "sin firma": `backend/src/middleware/auth.js:19`.
- **El token debe traer un id válido y un rol permitido**, y los errores 401 dan un mensaje genérico: `backend/src/middleware/auth.js:25-29`, `:34` y `:39`.
- **Los errores no muestran detalles internos** del programa ni de la base: `backend/src/middleware/error.js:46`. El registro de errores no guarda el contenido del mensaje, las cabeceras (donde va el token) ni los parámetros: `error.js:28-31`. El 404 no repite la dirección pedida: `error.js:12`.
- **`/api/health` no muestra los errores de la base**: `backend/src/services/health.service.js:11-13`.
- **No hay inyección SQL:** la semilla usa consultas con `?` (`backend/src/db/seed.js`), y `sqlList` solo recibe valores fijos que no se pueden cambiar (`backend/src/db/migrations.js:15-19`).
- **La propia base refuerza las reglas:** cada estudiante tiene una sola sesión en curso (`migrations.js:112-113`) y cada pregunta se responde una sola vez (`migrations.js:105`).
- **No hay secretos en el código:** `backend/src/db/seed-data.js:2` y `.env.example` sin valores.
- **No hay puntos de entrada para XSS en el frontend:** `frontend/src` no usa `v-html`, `innerHTML` ni `localStorage` (comprobado con búsqueda).

## Cómo lo comprobamos

- Cada riesgo con decisión **Mitigar** tendrá al menos una prueba automática en
  `backend/tests/security.test.js` (Vitest + Supertest, base de datos en memoria y solo usuarios
  ficticios). Cada prueba se nombra con el ID de su riesgo, por ejemplo: `R-01: no arranca con una clave corta`.
- Las pruebas de los riesgos de "Ahora" (R-01, R-02, R-03, R-05 y R-06) se escriben al corregirlos. Las de
  Sprint 1 (R-07 a R-11) se escriben con `/tdd` junto con cada endpoint.
- R-04 (aceptado) no lleva prueba propia: lo cubre la prueba del máximo de 2 horas (R-03).
- R-12 lo vigila el CI con Semgrep en cada push.
- Semgrep: la regla `ajinabraham.njsscan.good.good_ratelimiting.rate_limit_control` (en
  `backend/src/middleware/rateLimit.js`) se descartó como **falso positivo** y se excluye por ID exacto en
  `.github/workflows/ci.yml`. Es informativa (categoría "good"): avisa de que el límite de intentos de R-07
  **sí** existe, no de una vulnerabilidad, igual que las reglas `good_helmet_checks` ya excluidas.
- **Pruebas SE-01 a SE-03 (Taller A.4).** Prueban las piezas reales (`authenticate`, `authorize`, los
  validadores y el manejador de errores) montadas en una app de prueba dentro de `security.test.js` y, desde
  HU-01a, también los endpoints reales `POST /api/auth/login` y `GET /api/auth/me`:
  - **SE-01 (autenticación), hoy:** un token vencido, alterado, firmado con otra clave, con `alg: "none"`,
    sin rol válido o enviado sin "Bearer" recibe 401 con un mensaje genérico, sin detalles de la librería
    ni stack. **Hecho (HU-01a):** con un token emitido por el login real, alterarlo o dejarlo vencer da 401 en
    `/api/auth/me`, y el límite de intentos (R-07) tiene sus propias pruebas.
  - **SE-02 (roles e IDOR), hoy:** un estudiante en una ruta de docente recibe 403, y el rol se revisa antes
    que los datos. **Con rutas reales (HU-02a):** un
    estudiante o un docente que pide, consulta o responde la sesión de otro recibe 403 y nada cambia en la base.
    **Con rutas reales (HU-03a):** un docente que pide un curso o un estudiante ajeno, o un estudiante que entra a
    `/api/courses`, recibe 403 (R-08, RN-09). **HU-06 y HU-09:** lo mismo al crear cuentas y reiniciar contraseñas, y
    se comprueba que la base no cambió.
  - **SE-03 (inyección y XSS), hoy:** `' OR '1'='1` y `<script>alert(1)</script>` nunca causan un 500 ni
    muestran stack en la API real. Los validadores rechazan textos vacíos, cortos o demasiado largos (400), y
    un texto con código se devuelve como dato JSON, sin ejecutarse. **Sprint 1:** probarlo en los endpoints
    reales, con SQL parametrizado, y en las pantallas Vue (R-11). **Hecho en el login:** esas cargas en `login` o
    `password` dan 401 (o 400 si no son texto), nunca 500, y la respuesta no las repite. **Hecho en la práctica (HU-02a):** en
    `:id`, `topicId` y `exerciseId` dan 400. **Hecho en el panel del docente (HU-03a):** en `:id`, `:studentId` y
    `topicId` dan 400. **En las observaciones (HU-08):** en los ids dan 400 y en `text` se guardan y devuelven como texto literal.
    **Hecho al crear cuentas y reiniciar (HU-06, HU-09):** en la URL, el nombre y el usuario dan 400,
    no se guarda nada y la respuesta no las repite.
- **R-13 (cifrado):** una prueba lee los bytes de toda la base y comprueba que el texto plano no está; otras alteran
  el registro, la clave o el estudiante y comprueban que no se descifra (`observations.test.js`,
  `encryption.test.js`, `security.test.js`).
- **HU-05 (ejercicios del docente)** agrega rutas y textos nuevos, así que se volvieron a probar R-08, R-09 y R-11:
  - **R-08 / SE-02:** en todas las rutas de `/api/exercises`, un ejercicio ajeno o el rol estudiante dan 403 sin cambios en la
    base, y sin token dan 401. El autor y el estado los pone el servidor, no el cuerpo.
  - **R-09:** la respuesta correcta solo sale por rutas de docente. La pregunta de un ejercicio creado por la API le llega al
    estudiante sin `correctOption` ni `explanation`, y un borrador nunca sale en una práctica (`exercises.test.js`).
  - **R-11:** enunciado, opciones y explicación con HTML se ven como texto en la lista y en el formulario
    (`ExercisesView.test.js`, `ExerciseFormView.test.js`).
  - **SE-03:** las cargas de inyección en `:id`, `topicId` y `status` dan 400; en los textos se guardan y vuelven literales.
  - **Límite conocido:** los temas son compartidos, así que lo que publica un docente lo practican todos los cursos, sin
    revisión previa de otra persona.
- Un riesgo pasa a **Hecho** solo cuando su prueba pasa en el CI.
- **Última revisión (2026-12-15):** R-09, R-11, R-13 y R-14 pasaron a Hecho después de leer sus pruebas y ver el
  [CI de `main` en verde](https://github.com/munozgarciamateo-create/refuerza/actions/runs/49628479989) en el commit `30db865`.
  Después entró la HU-05, que vuelve a probar R-08, R-09 y R-11 con sus rutas y textos nuevos (ver arriba).
