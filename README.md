# Refuerza

Refuerza es una app web para que estudiantes de secundaria practiquen a su ritmo.

- El **estudiante** elige un tema, responde preguntas y ve **al instante** si acertó y por qué. La dificultad sube o baja
  según cómo le va.
- El **docente** ve qué estudiantes **necesitan refuerzo** y en qué tema, sin corregir a mano. También crea y publica
  ejercicios, crea las cuentas de sus estudiantes, reinicia contraseñas y anota observaciones privadas, que se guardan cifradas.

Como los estudiantes son menores de edad, el proyecto usa **solo datos ficticios** y guarda lo mínimo de cada uno.

**Pruébala:** https://refuerza.onrender.com

> Usa el plan gratis de Render. Si nadie entró en unos 15 minutos, la primera visita tarda cerca de un minuto. Los datos se
> borran en cada reinicio; más detalles en [`docs/operaciones.md`](docs/operaciones.md). Los usuarios de ejemplo están en
> [`docs/dominio.md`](docs/dominio.md) §9. Las contraseñas no están en el repositorio: pídelas al equipo.

## Equipo

- Leandro Ayaviri
- Augusto Guzman
- Oscar Lopez
- Mateo Muñoz García
- Julian Arduz

## Con qué está hecha

| Parte | Tecnología |
|---|---|
| Pantallas | Vue 3, Vite, Pinia y Axios |
| Servidor | Node.js con Express |
| Base de datos | SQLite |
| Pruebas | Vitest y Supertest |
| Revisión y publicación | GitHub Actions, Semgrep, Docker y Render |

## Cómo correrla en tu computadora

Necesitas **Node.js 22.22.2 o más nuevo de la versión 22, o 24.15 en adelante**.

**1. Servidor**, en una terminal:

```bash
cd backend
npm ci
cp .env.example .env
```

Abre `backend/.env` y llena los valores vacíos que son obligatorios. El archivo `.env` **nunca** se sube a Git.

| Variable | Qué poner |
|---|---|
| `JWT_SECRET` | Una clave de al menos 32 caracteres. Para crearla: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `OBSERVATIONS_ENCRYPTION_KEY` | Una clave de 32 bytes en base64. Para crearla: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `SEED_TEACHER_PASSWORD` y `SEED_STUDENT_PASSWORD` | Las contraseñas de las cuentas de ejemplo, de al menos 8 caracteres |

Si falta alguna, el servidor no arranca y te dice cuál. Después:

```bash
npm run dev
```

**2. Pantallas**, en otra terminal:

```bash
cd frontend
npm ci
npm run dev
```

**3.** Abre http://localhost:5173 y entra con un usuario de ejemplo de [`docs/dominio.md`](docs/dominio.md) §9 y la
contraseña que pusiste en `.env`.

## Cómo correrla con Docker Compose

```bash
cp .env.example .env      # en la raíz; llena las mismas variables de la tabla anterior
docker compose pull
docker compose up -d
```

Abre http://localhost:3001. Para apagarla: `docker compose down`.

> **¿Tienes una Mac con chip Apple (M1 o más nuevo)?** La imagen publicada es solo para procesadores Intel/AMD. Corre esto
> antes, en la misma terminal:
>
> ```bash
> export DOCKER_DEFAULT_PLATFORM=linux/amd64
> ```

Si `docker compose pull` dice `unauthorized` o `denied`, o quieres volver a una versión anterior, mira
[`docs/operaciones.md`](docs/operaciones.md).

## Cómo correr las pruebas

Después de `npm ci` en cada carpeta:

| Qué | Servidor | Pantallas |
|---|---|---|
| Pruebas | `cd backend && npm test` | `cd frontend && npm test` |
| Estilo del código | `cd backend && npm run lint` | `cd frontend && npm run lint` |
| Paquetes con fallas conocidas | `cd backend && npm audit --audit-level=high` | `cd frontend && npm audit --audit-level=high` |
| Armado para producción | No aplica | `cd frontend && npm run build` |

Las pruebas no necesitan el archivo `.env`: usan una base de datos en memoria y claves al azar. GitHub corre todo esto, más
Semgrep, en cada push y en cada pull request.

## Mapa de la documentación

| Documento | Para qué sirve |
|---|---|
| [`docs/RESUMEN-AVANCE.md`](docs/RESUMEN-AVANCE.md) | Qué está hecho y qué falta. Buen lugar para empezar |
| [`docs/dominio.md`](docs/dominio.md) | El problema, las reglas, las historias de usuario y los datos de ejemplo |
| [`docs/api.md`](docs/api.md) | Las rutas del servidor: qué reciben y qué responden |
| [`docs/arquitectura.md`](docs/arquitectura.md) | Cómo está armada la app, con diagramas C4 |
| [`docs/security-plan.md`](docs/security-plan.md) | Los riesgos de seguridad y qué hicimos con cada uno |
| [`docs/qa-plan.md`](docs/qa-plan.md) | El plan de pruebas, los resultados y el registro de defectos |
| [`docs/revision-ia.md`](docs/revision-ia.md) | La revisión de código con IA del PR #41: hallazgos y decisiones |
| [`docs/operaciones.md`](docs/operaciones.md) | Publicar, comprobar que funciona, volver atrás y preparar la demo |
| [`docs/prompts-log.md`](docs/prompts-log.md) | La bitácora de nuestro trabajo con la IA |
| [`docs/prompts-parte1.md`](docs/prompts-parte1.md) | Los prompts que preparamos para cada etapa |
| [`AGENTS.md`](AGENTS.md) | Las reglas que siguen el equipo y la IA al escribir código |
| [`GUIA-CLAUDE-CODE.md`](GUIA-CLAUDE-CODE.md) | La guía del taller adaptada a Claude Code |

## Uso de inteligencia artificial

Usamos **Claude Code**, de Anthropic, para programar y escribir pruebas. También nos ayudó con la documentación, incluido
este README.

Usamos Claude Code en vez de OpenCode: nuestros comandos (`/tdd` y `/audit-sec`) están en `.claude/commands/`.
El taller pide `.opencode/commands/`, por eso hay una copia igual ahí. Si cambia una carpeta, se cambia la otra.

- **Qué hace la IA:** propone un plan, escribe código y pruebas, y redacta documentos, siguiendo las reglas de
  [`AGENTS.md`](AGENTS.md).
- **Qué hacemos nosotros:** decidimos qué se construye, y revisamos y aprobamos cada plan y cada pull request. El resultado
  es responsabilidad nuestra.
- **Qué se revisa solo:** el CI (estilo, pruebas, paquetes y armado) y Semgrep revisan todos los cambios. Si algo falla, la
  app no se publica.
- **Nuestra regla de privacidad:** nunca darle datos reales de estudiantes, contraseñas ni claves.
- **La IA se equivoca.** Anotamos errores y correcciones en la bitácora, [`docs/prompts-log.md`](docs/prompts-log.md), y los
  defectos que encontramos en [`docs/qa-plan.md`](docs/qa-plan.md) §14.

La app en sí **no** usa inteligencia artificial: las preguntas están guardadas y la dificultad cambia con una regla fija.
