# Arquitectura — Refuerza (modelo C4)

> El modelo C4 es como un mapa con zoom: primero se ve el sistema completo (**contexto**),
> luego sus piezas grandes (**contenedores**) y al final las partes internas del backend
> (**componentes**). Este documento describe lo que hay **hoy** en el repositorio.
>
> Leyenda: **[hecho]** ya existe en el código · **[planeado]** todavía no existe
> (Sprint 1, Sprint 2 o Parte 2 del taller). Reglas de negocio (RN-xx) en
> [`dominio.md`](dominio.md); rutas en [`api.md`](api.md).
>
> Las historias de usuario (HU-xx) se validaron con el Informe de Design Thinking (entrevistas
> hipotéticas a 10 estudiantes). Falta confirmar con el docente el umbral de 60 %.

## 1. Nivel 1 — Contexto: quién usa Refuerza

```mermaid
flowchart LR
    T["Docente<br/>(teacher)"]
    S["Estudiante<br/>(student, menor de edad)"]
    R["Refuerza<br/>Práctica con corrección inmediata<br/>y alertas de refuerzo"]
    S -- "practica temas y ve al instante si acertó" --> R
    T -- "ve quién necesita refuerzo" --> R
    T -. "crea ejercicios y cuentas<br/>(planeado, Sprint 2)" .-> R
```

**Para la defensa:** Solo hay dos tipos de persona: el docente y el estudiante. El estudiante
practica y recibe la corrección al instante; el docente ve quién necesita ayuda sin corregir a
mano. No hay registro público: más adelante el docente creará las cuentas de sus estudiantes (RN-01).

## 2. Nivel 2 — Contenedores: las piezas grandes

```mermaid
flowchart TB
    T["Docente"]
    S["Estudiante"]
    DEV["Equipo de desarrollo"]

    subgraph RENDER["Render (servidor en la nube, plan gratis) · un solo contenedor Docker"]
        FE["Pantallas Vue 3<br/>(Vite, Pinia, Axios)<br/>[inicio hecho · pantallas Sprint 1 planeadas]"]
        API["API Express (Node.js)<br/>/api/health [hecho]<br/>resto de rutas [planeado]"]
        DB[("Base de datos SQLite<br/>archivo refuerza.db<br/>se recrea en cada despliegue")]
    end

    subgraph GH["GitHub Actions (revisión automática, CI)"]
        CI["lint · tests · npm audit<br/>build · Semgrep"]
    end

    T -- "navegador (celular o PC)" --> FE
    S -- "navegador (celular o PC)" --> FE
    FE -- "peticiones JSON con token" --> API
    API -- "consultas SQL parametrizadas" --> DB
    DEV -- "push / pull request" --> CI
    CI -- "solo si todo pasa en main:<br/>Deploy Hook con el commit exacto" --> RENDER
```

| Pieza | Qué hace | Estado |
|---|---|---|
| Pantallas Vue | Lo que ve el usuario en el navegador. En producción Express las entrega desde el mismo dominio que la API. | Página de inicio **[hecho]** · login, práctica y panel docente **[planeado, Sprint 1]** |
| API Express | Recibe las peticiones, revisa permisos y aplica las reglas. | `/api/health` **[hecho]** · `/auth`, `/topics`, `/practice-sessions`, `/courses` **[planeado, Sprint 1]** |
| SQLite | Guarda usuarios, cursos, temas, ejercicios, sesiones e intentos. El disco de Render es temporal: la semilla vuelve a cargar datos ficticios en cada inicio. | **[hecho]** (tablas y semilla) |
| GitHub Actions | Revisa cada cambio y, solo si todo pasa en `main`, pide a Render que despliegue. | **[hecho]** |
| Render | Ejecuta la imagen Docker y comprueba que esté viva con `/api/health`. | **[hecho]** |

**Para la defensa:** La app es un solo paquete en Render: Express entrega las pantallas Vue y
también responde la API, en el mismo dominio. Los datos viven en un archivo SQLite que se recrea
con datos ficticios en cada despliegue. GitHub Actions revisa cada cambio y solo publica en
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
| `routes/` | Une cada URL con su controlador y sus permisos. | `health.routes.js` **[hecho]** · `frontend.routes.js` **[hecho]** (solo se activa en producción, con `FRONTEND_DIST`) · auth, topics, practice-sessions, courses **[planeado, Sprint 1]** · exercises, students **[planeado, Sprint 2]** |
| `middleware/` | Revisa el token (JWT) y el rol; traduce errores al formato único. | `auth.js` **[hecho y probado, todavía sin rutas que proteger]** · `error.js` **[hecho]** |
| `controllers/` | Lee la petición y devuelve la respuesta. Sin SQL ni reglas. | `health.controller.js` **[hecho]** · resto **[planeado]** |
| `services/` | Reglas de negocio puras (RN-04 a RN-09). | `health.service.js` **[hecho]** · login, práctica, progreso **[planeado, Sprint 1]** · dificultad adaptativa RN-07 **[planeado, Parte 2 con `/tdd`]** |
| `models/` | Único lugar con SQL; siempre parametrizado (`?`). | `health.model.js` **[hecho]** · resto **[planeado]** |
| `db/` | Conexión, tablas con reglas (`CHECK`) y semilla ficticia. | **[hecho]** |
| `utils/` | Constantes de `dominio.md` §4, validadores y clases de error. | **[hecho]** |

**Para la defensa:** Cada petición pasa por las capas siempre en el mismo orden y ninguna se
salta. El SQL queda solo en `models/` y las reglas solo en `services/`. Si algo falla, el error
sube hasta `error.js`, que responde siempre con el mismo formato y sin mostrar detalles internos.

## 4. Controles de seguridad

### Hechos

| Control | Qué protege | Dónde |
|---|---|---|
| Revisión del token JWT: algoritmo fijo (HS256), contenido validado (`sub`, `role`), expira en 2 h. Protege `GET /api/auth/me` y cada ruta nueva del Sprint 1 | Evita tokens falsos o manipulados | `backend/src/middleware/auth.js`, `render.yaml` |
| Autorización por rol (`authorize`), también lista y probada | Un estudiante no entra a rutas de docente | `backend/src/middleware/auth.js` |
| Errores con formato único, sin stack ni SQL; los logs no guardan cuerpo, token ni query | No filtra detalles internos ni datos de estudiantes | `backend/src/middleware/error.js` |
| Cabeceras de seguridad (`helmet`) | Ataques comunes del navegador | `backend/src/app.js` |
| CORS limitado a un solo origen (`FRONTEND_URL`). En producción no hace falta, porque todo está en el mismo dominio | Otras páginas web no pueden usar la API | `backend/src/app.js`, `backend/src/config.js` |
| Contraseñas de la semilla guardadas con bcrypt (`bcryptjs`) | Nadie puede leer las contraseñas en la base | `backend/src/db/seed.js` |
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

### Planeados

| Control | Qué protege | Cuándo |
|---|---|---|
| Conectar `authenticate` y `authorize` a cada ruta nueva | Nadie entra sin token ni con el rol equivocado | Sprint 1 |
| Anti-IDOR: verificar que la sesión o el curso sea del usuario | Nadie ve datos de otro estudiante o curso (RN-09) | Sprint 1 |
| Ocultar `correctOption` y `explanation` antes de responder; mostrar solo `displayName` en el progreso del curso | Evita trampas y fugas de datos (RN-05, RN-10) | Sprint 1 |
| Validar las entradas de cada endpoint (los validadores de `utils/validators.js` ya existen) | Datos mal formados o fuera de rango | Sprint 1 |

**Para la defensa:** La tabla separa con honestidad lo que ya funciona de lo que viene. La base
(revisión de tokens, errores seguros, secretos fuera del código y un CI que bloquea cambios
inseguros) ya está lista; la protección de cada dato de estudiante llega con los endpoints del Sprint 1.

## 5. Referencias

- [`AGENTS.md`](../AGENTS.md): reglas del proyecto y operación.
- [`docs/dominio.md`](dominio.md): entidades, constantes y reglas de negocio.
- [`docs/api.md`](api.md): contrato de la API.
- [`render.yaml`](../render.yaml), [`Dockerfile`](../Dockerfile) y
  [`.github/workflows/ci.yml`](../.github/workflows/ci.yml): despliegue y CI.
