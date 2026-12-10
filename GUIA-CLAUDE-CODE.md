# Guía del taller adaptada a Claude Code

La guía original usa **OpenCode**. Este documento traduce cada paso a **Claude Code**
sin cambiar los entregables, salvo dos nombres de carpeta (ver tabla). Proyecto de
ejemplo: **Refuerza** (práctica personalizada para colegios de secundaria,
Proyecto Integrador línea 2).

> Antes de empezar: confirmen con el docente que pueden usar Claude Code en lugar de
> OpenCode, sobre todo por la Parte 3.2 ("usando exclusivamente OpenCode") y la rúbrica,
> que menciona `.opencode/commands/`.

## 1. Instalación y arranque

```bash
# macOS / Linux / WSL
curl -fsSL https://claude.ai/install.sh | bash

# Windows PowerShell
irm https://claude.ai/install.ps1 | iex
```
En Windows nativo conviene tener Git for Windows instalado para que Claude Code use Bash.
Luego, dentro de la carpeta del proyecto:
```bash
claude --version   # comprobar
claude             # abre la sesión interactiva en la terminal
```
Necesitas una cuenta de Claude (plan Pro o superior) o una API key de la Console.
También existe la app de escritorio, si prefieres no usar la terminal.

## 2. Tabla de equivalencias OpenCode → Claude Code

| Acción en la guía | OpenCode | Claude Code |
|---|---|---|
| Conectar proveedor / modelo | `/connect`, `/models` | Inicias sesión al primer arranque; `/model` cambia el modelo |
| Alternar Plan / Build | `Tab` | **`Shift+Tab`** recorre los modos: normal → auto-accept de ediciones → **Plan**. También `/plan` |
| "Modo Build" | Build | Modo normal (pide permiso antes de cada edición/comando) o auto-accept |
| Archivo de reglas que se carga solo | `AGENTS.md` | **`CLAUDE.md`**. Claude Code no lee `AGENTS.md` por sí solo: el `CLAUDE.md` del kit empieza con `@AGENTS.md`, que lo importa |
| Inicializar contexto | `/init` | `/init` (si ya hay `CLAUDE.md`, sugiere mejoras en vez de sobrescribir) |
| Inyectar un archivo al prompt | `@docs/api.md` | `@docs/api.md` (igual) |
| Ejecutar comando de terminal | `!npm test` | `!npm test` (igual; la salida queda en la sesión) |
| Comandos del equipo | `.opencode/commands/*.md` | **`.claude/commands/*.md`** con `$ARGUMENTS` (igual). Se invocan con `/tdd ...` y `/audit-sec` |
| Sesión limpia | `Ctrl+X` luego `N` | **`/clear`** (o salir y volver a ejecutar `claude`) |
| Ver qué contexto está cargado | — | `/memory` y `/context` |
| Deshacer cambios de la IA | git | `Esc Esc` (rewind) además de git |
| Agregar una regla rápida al contexto | editar `AGENTS.md` | Editar `AGENTS.md` (prefiere esto a `#`, para que quede versionado y lo lea cualquier herramienta) |

**Regla de oro (adaptada):** `Shift+Tab` hasta *plan mode* → revisar propuesta → aprobar
el plan (Claude sale de plan mode y edita) → `!cd backend && npm test` → `!git diff`.

## 3. Archivos del kit (cópialos a la raíz de tu repo)

```
AGENTS.md                      ← reglas del proyecto (entregable de la rúbrica)
CLAUDE.md                      ← importa AGENTS.md + reglas propias de Claude Code
.claude/commands/tdd.md        ← equivale a .opencode/commands/tdd.md
.claude/commands/audit-sec.md  ← equivale a .opencode/commands/audit-sec.md
.claude/settings.json          ← impide leer .env y hacer git push desde la IA
.gitignore
docs/dominio.md                ← actores, reglas RN-01..RN-11, estados, historias de usuario
docs/api.md                    ← contrato exacto de la API
docs/prompts-log.md            ← plantilla de bitácora (llénala con iteraciones reales)
```
En el README del repo, anota que el equipo usó Claude Code y que `.claude/commands/`
reemplaza a `.opencode/commands/`. Así el equipo que reciba su repo en la Parte 3.2 lo sabrá.

## 4. Parte 1 paso a paso

### 1.1 MedApp
```bash
git clone https://github.com/tebo/medapp && cd medapp
docker compose up --build     # o npm install && npm run dev en backend/ y frontend/
```
Lean en `http://localhost:5173/guia-ia` los capítulos 2, 5 y 6. Un buen primer prompt
en Claude Code (en plan mode) dentro de `medapp/`:
```
Explícame la arquitectura de este repo por capas y dime qué partes de backend/src
corresponden a db, models, services, controllers, routes y middleware.
No edites nada.
```
Detalle útil para la Parte 2: en MedApp, `POST /auth/register` acepta `role: "doctor"`.
En Refuerza no hay registro público: las cuentas de estudiantes las crea su docente (RN-01).

### 1.2 Kit de contexto
Creen el repo nuevo, copien el kit, **revísenlo en equipo y ajústenlo** (constantes,
reglas, nombres). Hagan el primer commit **antes** de pedir código:
```bash
git init && git add . && git commit -m "docs: kit de contexto inicial"
claude
/memory        # confirmar que CLAUDE.md (y AGENTS.md importado) están cargados
```

### 1.3 Módulo por módulo (orden sugerido)
Un `/clear` entre módulos. En cada uno: plan mode → prompt de 5 bloques → revisar → aprobar → tests → commit.

1. `db/` (migraciones + semilla) → 2. `utils/` (constants, errors, validators) →
3. `models/` → 4. `services/` (auth, practice, progress) → 5. `middleware/` →
6. `controllers/` + `routes/` → 7. frontend (store Pinia, api.js, vistas).

Ejemplo para el servicio de práctica:
```
[ROL] Actúa como ingeniero backend senior en Node.js + Express + better-sqlite3.

[CONTEXTO] Revisa @docs/dominio.md y @docs/api.md respetando las reglas de AGENTS.md.

[TAREA ATÓMICA] Propón el diseño de `backend/src/services/practice.service.js`
para iniciar una sesión, entregar la siguiente pregunta y responder (RN-04 a RN-06, RN-08).

[RESTRICCIONES]
- Estamos en plan mode: no modifiques archivos todavía.
- Cero dependencias de Express (`req`/`res`) en `services/`.
- Usa las constantes de dominio.md §4; nada de números mágicos.
- La pregunta que se entrega al estudiante nunca incluye correctOption ni explanation.

[VERIFICACIÓN] Lista qué archivos se crearán, las firmas de las funciones y qué
pruebas unitarias debemos escribir (incluye los casos límite).
```
Cuando el plan esté bien, apruébalo para que Claude lo implemente. Antes del commit:
```
!cd backend && npm test
!git diff --stat
```
Lean el diff completo. Si alguien no puede explicar una línea, no se sube.

### 1.4 Bitácora
Cada vez que la IA se equivoque, anoten la iteración en `docs/prompts-log.md` **en el
momento**, con el prompt exacto, y agreguen la regla a `AGENTS.md`/`docs/api.md` en el
mismo commit. Al final de la plantilla hay una lista de errores típicos que conviene revisar.

## 5. Parte 2 con Claude Code

- **TDD:** sesión limpia (`/clear`) → `/tdd RN-07: subir de nivel tras 3 aciertos seguidos y bajar tras 2 errores seguidos`.
  El comando se detiene después de la fase Red para que vean que los tests fallan. Guarden
  esa salida para `docs/qa-plan.md`.
- **Auditoría:** plan mode → `/audit-sec`. Revisen a mano cada hallazgo, descarten falsos
  positivos, agreguen riesgos del dominio (por ejemplo, un docente que ve estudiantes de otro
  curso o un estudiante que recibe la respuesta correcta antes de responder) y armen la matriz de 6+ amenazas en `docs/security-plan.md`.
- **Hardening:** un control por sesión (anti-IDOR, JWT corto o cookie HttpOnly, `helmet`
  + `express-rate-limit` en `/auth/login`, validación de entradas), cada uno con su test en
  `backend/tests/security.test.js` (SE-01, SE-02, SE-03).
- **Cerrar el ciclo:** agreguen `## Guardrails de Seguridad` a `AGENTS.md`. Como `CLAUDE.md`
  lo importa, Claude Code lo verá en cada sesión.
- **Extra opcional:** `.claude/settings.json` del kit ya impide que la IA lea `.env` o haga
  `git push`. Pueden mencionarlo en el plan de seguridad como control sobre la propia herramienta.

## 6. Parte 3 con Claude Code

- Mismo flujo (plan → aprobar → probar) para el volumen de SQLite, `.env.example`, el
  `GET /api/health` con verificación real de la base de datos (el de MedApp solo responde
  `ok`), `ci.yml` con security gate y `docker.yml` hacia GHCR. Tomen como base los archivos
  de MedApp.
- Los workflows se ejecutan en GitHub, no en tu PC. Prueben localmente lo que puedan
  (`npm ci && npm test`, `npm audit --audit-level=high`, `docker compose up --build`) y
  luego hagan push a una rama para ver el pipeline.
- **Mantenimiento cruzado:** si el otro equipo usa OpenCode, su `AGENTS.md` lo pueden
  importar ustedes con un `CLAUDE.md` de una línea (`@AGENTS.md`). Si ustedes entregan
  con Claude Code, su `CLAUDE.md` + `.claude/commands/` le sirven a quien reciba el repo.
  Si recibe OpenCode, puede copiar `.claude/commands/*.md` a `.opencode/commands/`, porque
  el formato es el mismo.

## 7. Checklist con los nombres de Claude Code

- [ ] `AGENTS.md` + `CLAUDE.md` (con `@AGENTS.md`)
- [ ] `.claude/commands/tdd.md` y `.claude/commands/audit-sec.md`
- [ ] `docs/dominio.md`, `docs/api.md`, `docs/prompts-log.md` (≥ 5 iteraciones reales)
- [ ] `docs/qa-plan.md`, `docs/security-plan.md` (matriz de riesgos + bitácora de defectos)
- [ ] `docs/operaciones.md` (despliegue, smoke test a `/health`, ensayo de rollback v1.1.0 → v1.0.0)
- [ ] `backend/tests/` (incluye `security.test.js`) y `frontend/tests/` al 100 %
- [ ] `.github/workflows/ci.yml` (con security gate) y `docker.yml` activos
