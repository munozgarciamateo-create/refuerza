# Arquitectura — Refuerza (modelo C4)

> El modelo C4 es como un mapa con zoom: primero se ve el sistema completo (**contexto**),
> luego sus piezas grandes (**contenedores**) y al final las partes internas del backend
> (**componentes**). Este documento describe lo que hay **hoy** en el repositorio.
>
> Leyenda: **[hecho]** ya existe en `main` ·
> **[planeado]** todavía no existe. Reglas de negocio (RN-xx) en
> [`dominio.md`](dominio.md); rutas en [`api.md`](api.md).
>
> Las historias de usuario (HU-xx) se validaron con el Informe de Design Thinking (entrevistas
> a 10 estudiantes y a un docente). El docente está de acuerdo con el umbral de 60 %.

## 1. Nivel 1 — Contexto: quién usa Refuerza

```mermaid
flowchart LR
    T["Docente<br/>(teacher)"]
    S["Estudiante<br/>(student, menor de edad)"]
    R["Refuerza<br/>Práctica con corrección inmediata<br/>y alertas de refuerzo"]
    S -- "practica temas y ve al instante si acertó" --> R
    T -- "ve quién necesita refuerzo" --> R
    T -- "crea cuentas y reinicia contraseñas<br/>escribe observaciones privadas" --> R
    T -- "crea, publica y archiva ejercicios" --> R
```

**Para la defensa:** Solo hay dos tipos de persona: el docente y el estudiante. El estudiante
practica y recibe la corrección al instante; el docente ve quién necesita ayuda sin corregir a
mano. No hay registro público: el docente crea las cuentas de sus estudiantes (RN-01). También puede
anotar observaciones privadas, que se guardan cifradas y solo lee quien las escribió (RN-10).

## 2. Nivel 2 — Contenedores: las piezas grandes

```mermaid
flowchart TB
    T["Docente"]
    S["Estudiante"]
    DEV["Equipo de desarrollo"]

    subgraph RENDER["Render (servidor en la nube, plan gratis) · un solo contenedor Docker"]
        FE["Pantallas Vue 3<br/>(Vite, Pinia, Axios)<br/>ingreso · práctica · panel del docente<br/>cuentas · observaciones · ejercicios"]
        API["API Express (Node.js)<br/>/api/health · /api/auth · /api/topics<br/>/api/practice-sessions · /api/courses<br/>/api/exercises"]
        DB[("Base de datos SQLite<br/>archivo refuerza.db<br/>observaciones cifradas<br/>se borra en cada reinicio")]
        ENV["Variables de entorno (secretos)<br/>JWT_SECRET<br/>OBSERVATIONS_ENCRYPTION_KEY"]
    end

    subgraph GH["GitHub Actions (revisión automática, CI)"]
        CI["lint · tests · npm audit<br/>build · Semgrep"]
    end

    T -- "navegador (celular o PC)" --> FE
    S -- "navegador (celular o PC)" --> FE
    FE -- "peticiones JSON con token" --> API
    API -- "consultas SQL parametrizadas" --> DB
    ENV -- "se leen al arrancar;<br/>si faltan, no arranca" --> API
    DEV -- "push / pull request" --> CI
    CI -- "solo si todo pasa en main:<br/>Deploy Hook con el commit exacto" --> RENDER
```

| Pieza | Qué hace | Estado |
|---|---|---|
| Pantallas Vue | Lo que ve el usuario en el navegador. En producción Express las entrega desde el mismo dominio que la API. | Ingreso, temas, práctica, panel del docente, crear cuentas, reiniciar contraseña, observaciones y ejercicios **[hecho]** · mi progreso **[planeado, HU-07]** |
| API Express | Recibe las peticiones, revisa permisos y aplica las reglas. | `/health`, `/auth`, `/topics`, `/practice-sessions`, `/courses` (con cuentas y observaciones) y `/exercises` **[hecho]** |
| SQLite | Guarda usuarios, cursos, temas, ejercicios, sesiones, intentos y observaciones (estas, cifradas). El disco de Render es temporal: la semilla vuelve a cargar datos ficticios en cada inicio (ver [`operaciones.md`](operaciones.md)). | **[hecho]** |
| Variables de entorno | Guardan los secretos fuera del código y de la base. `JWT_SECRET` firma los tokens y `OBSERVATIONS_ENCRYPTION_KEY` cifra las observaciones. Las dos las genera Render. | **[hecho]** |
| GitHub Actions | Revisa cada cambio y, solo si todo pasa en `main`, pide a Render que despliegue. | **[hecho]** |
| Render | Ejecuta la imagen Docker y comprueba que esté viva con `/api/health`. | **[hecho]** |

**Para la defensa:** La app es un solo paquete en Render: Express entrega las pantallas Vue y
también responde la API, en el mismo dominio. Los datos viven en un archivo SQLite que se recrea
con datos ficticios en cada despliegue o reinicio. La clave que cifra las observaciones está en las
variables de entorno, nunca en la base: quien copie solo la base no puede leerlas. GitHub Actions revisa cada cambio y solo publica en
Render si todo está en verde en `main`.

## 3. Nivel 3 — Componentes del backend: cómo viaja una petición

```mermaid
flowchart LR
    REQ(["Petición HTTP"]) --> R
    R["routes/<br/>decide quién atiende cada URL"] --> M
    M["middleware/auth.js<br/>¿token válido? ¿rol correcto?"] --> C
    C["controllers/<br/>lee la petición y arma la respuesta"] --> SV
    SV["services/<br/>reglas del negocio (RN-xx)"] --> MD
    MD["models/<br/>SQL con ? y nombres en camelCase"] --> D
    D[("db/<br/>conexión, tablas y semilla")]
    U["utils/<br/>constantes, validadores y errores"]
    E["middleware/error.js<br/>responde siempre { error, details? }"]
    RES(["Respuesta JSON"])
    C -- "respuesta correcta" --> RES
    SV -. "lanza error (400/403/404/409)" .-> C
    C -- "pasa el error" --> E
    M -- "401 / 403" --> E
    E --> RES
    C -. usa .-> U
    SV -. usa .-> U
    M -. usa .-> U
```

| Capa | Responsabilidad | Hoy en el repo |
|---|---|---|
| `routes/` | Une cada URL con su controlador y sus permisos. | `health`, `auth`, `topic`, `practiceSession`, `course` y `exercise` **[hecho]** · `frontend` **[hecho]** (solo se activa en producción, con `FRONTEND_DIST`) |
| `middleware/` | Revisa el token (JWT) y el rol, limita los intentos y traduce errores al formato único. | `auth.js`, `rateLimit.js` (login y reinicio de contraseñas) y `error.js` **[hecho]** |
| `controllers/` | Lee la petición y devuelve la respuesta. Sin SQL ni reglas. | `health`, `auth`, `topic`, `practiceSession`, `course`, `student`, `observation` y `exercise` **[hecho]** |
| `services/` | Reglas de negocio puras (RN-01 a RN-10). | `health`, `auth`, `topic`, `practice`, `difficulty` (RN-07), `course`, `student`, `observation` y `exercise` **[hecho]** |
| `models/` | Único lugar con SQL; siempre parametrizado (`?`). | `health`, `user`, `course`, `topic`, `exercise`, `practiceSession`, `attempt`, `observation` y `transaction` **[hecho]** |
| `db/` | Conexión, tablas con reglas (`CHECK`) y semilla ficticia. | **[hecho]** |
| `utils/` | Constantes de `dominio.md` §4, validadores, clases de error y cifrado (`encryption.js`). | **[hecho]** |

**Para la defensa:** Cada petición pasa por las capas siempre en el mismo orden y ninguna se
salta. El SQL queda solo en `models/` y las reglas solo en `services/`. Si algo falla, el error
sube hasta `error.js`, que responde siempre con el mismo formato y sin mostrar detalles internos.

### 3.1 Zoom a los módulos del docente: cursos, cuentas y observaciones

Las tres partes cuelgan de `/api/courses` y solo entra el rol `teacher`.

```mermaid
flowchart LR
    REQ(["Petición del docente"]) --> AUTH["auth.js<br/>token y rol teacher"]
    AUTH --> CC["course.controller<br/>cursos y progreso"]
    AUTH --> RL["rateLimit.js<br/>máx. 10 reinicios cada 15 min"]
    AUTH -- "crear cuenta" --> SC["student.controller<br/>cuentas"]
    RL -- "reiniciar contraseña" --> SC
    AUTH --> OC["observation.controller<br/>observaciones"]
    CC --> CS["course.service<br/>¿el curso es suyo?<br/>¿el estudiante es de ese curso?"]
    SC --> SS["student.service<br/>crea la cuenta o genera<br/>la contraseña temporal"]
    OC --> OS["observation.service<br/>cifra al guardar,<br/>descifra al leer"]
    SS -- "comprueba el dueño" --> CS
    OS -- "comprueba el dueño" --> CS
    OS --> ENC["encryption.js<br/>AES-256-GCM"]
    KEY["OBSERVATIONS_ENCRYPTION_KEY<br/>(variable de entorno, vía config.js)"] --> OS
    CS --> M1["course · user · topic<br/>practiceSession .model"]
    SS --> M2["user.model<br/>solo guarda el hash bcrypt"]
    OS --> M3["observation.model<br/>solo guarda texto cifrado"]
    M1 --> DB[("SQLite")]
    M2 --> DB
    M3 --> DB
```

| Módulo | Qué hace | Cómo se protege |
|---|---|---|
| Cursos (HU-03) | Lista los cursos del docente, el progreso por tema y las prácticas de un estudiante. | `findOwnedCourse` y `findOwnedStudent` comprueban en la base quién es el dueño (RN-09, R-08). |
| Cuentas (HU-06, HU-09) | Crea cuentas de estudiantes y reinicia contraseñas. | La contraseña temporal se muestra una sola vez y en la base queda solo su hash. Hay un límite de reinicios (R-14). |
| Observaciones (HU-08) | Guarda notas privadas sobre un estudiante. | Se cifran antes de llegar a la base. Cada registro queda atado a su estudiante y a su autor (R-13). |

Los ejercicios (HU-05) van aparte, en `/api/exercises`, porque no dependen de un curso. `exercise.service` tiene su propia
puerta, `findOwnedExercise`: cada docente solo ve y cambia los ejercicios que creó.

**Para la defensa:** Cuentas y observaciones no repiten la revisión de permisos: las dos le preguntan a
`course.service` si el curso y el estudiante son de ese docente. Así hay una sola puerta que cuidar. El cifrado
ocurre en el servicio, de modo que la base nunca recibe el texto original.

## 4. Controles de seguridad

### Hechos

| Control | Qué protege | Dónde |
|---|---|---|
| Revisión del token JWT: algoritmo fijo (HS256), contenido validado (`sub`, `role`), expira en 2 h. Protege todas las rutas de `/api`, salvo `/health` y el login | Evita tokens falsos o manipulados | `backend/src/middleware/auth.js`, `render.yaml` |
| Autorización por rol (`authorize`) en cada ruta protegida | Un estudiante no entra a rutas de docente | `backend/src/middleware/auth.js` |
| Errores con formato único, sin stack ni SQL; los logs no guardan cuerpo, token ni query | No filtra detalles internos ni datos de estudiantes | `backend/src/middleware/error.js` |
| Cabeceras de seguridad (`helmet`) | Ataques comunes del navegador | `backend/src/app.js` |
| CORS limitado a un solo origen (`FRONTEND_URL`). En producción no hace falta, porque todo está en el mismo dominio | Otras páginas web no pueden usar la API | `backend/src/app.js`, `backend/src/config.js` |
| Contraseñas guardadas con bcrypt (`bcryptjs`) | Nadie puede leer las contraseñas en la base | `backend/src/db/seed.js`, `backend/src/services/student.service.js` |
| Reglas en la base (`CHECK` de rol, nivel y opciones; claves foráneas activas) | Datos inválidos no entran aunque falle el código | `backend/src/db/migrations.js`, `backend/src/db/database.js` |
| Secretos fuera del repo; el servidor no arranca si faltan | Contraseñas y claves no quedan en GitHub | `backend/src/config.js`, `render.yaml` |
| Solo datos ficticios en semilla y tests | Privacidad de menores (RN-10) | `backend/src/db/seed-data.js`, `backend/tests/` |
| CI con `npm audit` (nivel alto), Semgrep (OWASP), acciones fijadas por SHA y permisos mínimos | Dependencias vulnerables y código inseguro | `.github/workflows/ci.yml` |
| Despliegue solo si el CI pasa en `main`; el secreto vive en el environment `production` | Nada sin revisar llega a producción | `.github/workflows/ci.yml` |
| Imagen Docker sin secretos, usuario sin privilegios (`node`) y chequeo de salud | Limita el daño si alguien entra al contenedor | `Dockerfile` |
| Login que compara la contraseña con bcrypt (también contra un hash ficticio si el usuario no existe) y responde siempre "Credenciales inválidas" | No revela si el usuario existe | `backend/src/services/auth.service.js` |
| Límite de intentos de login (429): 5 fallos por cuenta e IP y 50 por IP cada 15 min; los aciertos no cuentan. La IP real sale de `TRUST_PROXY_HOPS` | Adivinar contraseñas a la fuerza (R-07) | `backend/src/middleware/rateLimit.js`, `backend/src/config.js`, `render.yaml` |
| Usuarios devueltos con lista blanca de campos (nunca `passwordHash`); el token lleva solo `{ sub, role }` | Fuga de datos de menores (R-10) | `backend/src/models/user.model.js` |
| Cifrado AES-256-GCM de las observaciones del docente, con la clave fuera de la base | Notas privadas sobre menores (RN-10, R-13) | `backend/src/utils/encryption.js`, `backend/src/services/observation.service.js` |

| Anti-IDOR: se comprueba en la base que la sesión, el curso, el estudiante o el ejercicio sea del usuario | Nadie ve ni cambia datos ajenos (RN-09, R-08) | `backend/src/services/practice.service.js`, `backend/src/services/course.service.js`, `backend/src/services/exercise.service.js` |
| La pregunta llega sin `correctOption` ni `explanation`, y solo se responde una vez | Trampas y fugas de la respuesta (RN-05, RN-06, R-09) | `backend/src/models/exercise.model.js`, `backend/src/services/practice.service.js` |
| El panel del docente muestra de cada estudiante solo `id` y `displayName` | Datos de menores (RN-10, R-10) | `backend/src/models/user.model.js`, `backend/src/services/course.service.js` |
| Validación de las entradas de cada ruta | Datos mal formados o fuera de rango | `backend/src/utils/validators.js` |
| Contraseña temporal al azar, visible una sola vez, y máximo 10 reinicios por docente cada 15 min | Robo o abuso de cuentas (R-14) | `backend/src/services/student.service.js`, `backend/src/middleware/rateLimit.js` |
| Textos siempre con `{{ }}`; el lint prohíbe `v-html` | Código dañino en las pantallas (R-11) | `frontend/eslint.config.js` |

### Pendientes

| Control | Qué protege | Cuándo |
|---|---|---|
| Disco persistente o base externa, con copias de seguridad | Que no se pierdan los datos de un colegio real | Solo si se usa fuera de la demo |

**Para la defensa:** Los controles de la primera tabla ya funcionan en `main`. El detalle de cada riesgo, su estado y
sus pruebas está en [`security-plan.md`](security-plan.md).

## 5. Referencias

- [`AGENTS.md`](../AGENTS.md): reglas del proyecto y operación.
- [`docs/dominio.md`](dominio.md): entidades, constantes y reglas de negocio.
- [`docs/api.md`](api.md): contrato de la API.
- [`docs/security-plan.md`](security-plan.md): riesgos y su estado.
- [`docs/qa-plan.md`](qa-plan.md): plan de pruebas y registro de defectos.
- [`docs/operaciones.md`](operaciones.md): despliegue, límites de Render y rollback.
- [`render.yaml`](../render.yaml), [`Dockerfile`](../Dockerfile) y
  [`.github/workflows/ci.yml`](../.github/workflows/ci.yml): despliegue y CI.
