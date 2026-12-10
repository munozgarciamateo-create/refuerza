# Resumen de avance — Refuerza

Proyecto: **Refuerza**, plataforma de práctica personalizada para colegios de secundaria
(Proyecto Integrador, línea 2: "Plataforma de Apoyo al Aprendizaje y Práctica Personalizada").
Se construye siguiendo el **Taller de Desarrollo Asistido por IA** (guía de OpenCode,
adaptada a Claude Code en `GUIA-CLAUDE-CODE.md`).

## 0. Cambio de dominio (2026-12-10)

El kit se armó al principio para "reservas de laboratorio" (LabReserva). Al revisar el
Proyecto Integrador, el equipo lo cambió a la línea 2 (práctica personalizada).

| Se conserva (no depende del tema) | Cambió |
|---|---|
| Repo Git y sus 3 commits | `docs/dominio.md`: problema, roles `teacher`/`student`, reglas RN-01..RN-11, historias de usuario, RNF |
| Esqueleto M0 de backend y frontend | `docs/api.md`: login, temas, sesiones de práctica, panel docente |
| `config.js` sin secreto JWT por defecto | `AGENTS.md`: descripción + sección "Privacidad de Menores" |
| vite 8 / vitest 5 sin vulnerabilidades altas | `docs/prompts-parte1.md`: M0b (renombrar) y M1–M9 del nuevo dominio |
| Reglas de capas, Node 22.22.2+/24.15+, `npm audit` | `docs/prompts-log.md`: campos que pide el proyecto y meta de 10 entradas |
| Comandos `/tdd` y `/audit-sec` | `/audit-sec`: se ajusta en M0b |

## 1. Qué es Refuerza

- El **estudiante** elige un tema (ej. Fracciones), responde 10 preguntas de opción múltiple y
  **ve al instante** si acertó, cuál era la correcta y la explicación. La dificultad (niveles 1–3)
  se adapta a su desempeño.
- El **docente** ve por curso y por tema qué estudiantes **necesitan refuerzo** (menos del 60 %
  de aciertos), sin corregir a mano.
- Datos de menores: solo nombre + inicial y un usuario; nada de datos reales; cada rol ve solo lo suyo.

**Sprint 1 (incremento pequeño):** HU-01 iniciar sesión, HU-02 practicar con
retroalimentación inmediata, HU-03 panel "quién necesita refuerzo".

## 2. Dónde está cada cosa

| Qué | Dónde |
|---|---|
| App de referencia | `~/Desktop/medapp` |
| Tu proyecto (repo Git) | `~/Desktop/labreserva` (se puede renombrar la carpeta a `refuerza`) |
| Guía del taller adaptada a Claude Code | `GUIA-CLAUDE-CODE.md` |
| Reglas del proyecto | `AGENTS.md` (Claude lo carga vía `CLAUDE.md`) |
| Negocio, historias de usuario, RNF | `docs/dominio.md` |
| Contrato de la API | `docs/api.md` |
| Prompts de cada módulo | `docs/prompts-parte1.md` |
| Bitácora de prompts | `docs/prompts-log.md` |

## 3. Lo que ya está hecho ✅

**Taller 1.1 — Explorar MedApp**
- Node.js y Claude Code instalados; MedApp clonado y corriendo (`localhost:3001` y `:5173`).
- Leídos los capítulos 2, 5 y 6 de la guía de IA.
- Hallazgos de seguridad en MedApp (útiles para la Parte 2 y la defensa): el registro acepta
  `"role":"doctor"`; `JWT_SECRET` con valor por defecto; token de 7 días; `/health` no revisa la BD.

**Taller 1.2 — Kit de contexto**
- Repo con `main`, `AGENTS.md`, `CLAUDE.md`, `.claude/commands/`, `docs/`. Commit `3d53ba5`.

**Taller 1.3 — Módulos**
- Claude Code preparado: `/add-dir ../medapp`, auto-memory apagada, trabajo en plan mode + aprobación manual.
- **M0 esqueleto** → commit `aa07b35`.
- **Actualización vite 8 / vitest 5** por `npm audit` → commit `0fab179`.

**Taller 1.4 — Bitácora**
- Iteración 1 escrita (versiones vulnerables copiadas de MedApp).

## 4. Lo que sigue ⏳

### 4.1 Ahora mismo
1. Commit de los documentos del cambio de dominio:
   `git add . && git commit -m "docs: cambio de dominio a Refuerza (Proyecto Integrador, línea 2)"`
2. Escribir la **iteración 2** de la bitácora.
3. **M0b**: renombrar LabReserva → Refuerza en el código (prompt en `docs/prompts-parte1.md`).
4. (Opcional) Renombrar la carpeta: `cd ~/Desktop && mv labreserva refuerza`.

### 4.2 Taller Parte 1 (1.3 y 1.4) = Sprint 1 del proyecto
| Módulo | Qué construye | HU |
|---|---|---|
| M1 | Base de datos + semilla ficticia (2 temas × 15 ejercicios) | todas |
| M2 | Constantes, errores, validadores | HU-02, HU-03 |
| M3 | Modelos (SQL parametrizado) | todas |
| M4 | Servicio de login | HU-01 |
| M5 | Servicios de práctica y progreso | HU-02, HU-03 |
| M6 | Middleware JWT, roles, errores | todas |
| M7 | Controladores, rutas, `/health` | todas |
| M8 | Frontend: api.js y stores | todas |
| M9 | Frontend: vistas (login, práctica, panel docente) | todas |

Cada error real de la IA → una iteración en `docs/prompts-log.md`.

### 4.3 Taller Parte 2 — QA y seguridad
- `/tdd` para **RN-07 (dificultad adaptativa, HU-04)**: tests en rojo → código → refactor.
- `docs/qa-plan.md`: estrategia de pruebas + bitácora de defectos.
- `/audit-sec` + matriz de 6+ amenazas en `docs/security-plan.md` (IDOR entre cursos,
  filtrar la respuesta correcta, fuerza bruta en login, XSS en enunciados, JWT, datos de menores).
- Hardening con tests `security.test.js`; sección "Guardrails de Seguridad" en `AGENTS.md`.

### 4.4 Taller Parte 3 — DevOps
- Docker + volumen SQLite, `.env.example`, `/health` real.
- `ci.yml` (tests, build, `npm audit`, SAST) y `docker.yml` → GHCR, con Node 22.22.2+ o 24.15+.
- Despliegue, smoke test, rollback `v1.1.0 → v1.0.0` en `docs/operaciones.md`.
- Mantenimiento cruzado con otro equipo.

### 4.5 Proyecto Integrador — lo que el taller no cubre
| Entregable | Qué falta |
|---|---|
| 1. Requisitos y Design Thinking | **Entrevistas reales** (docentes y estudiantes de secundaria, por ej. de su colegio de egreso), **User Personas**, **mapas de empatía**. Con eso validar o ajustar las HU, las constantes y los RNF de `dominio.md`. |
| 2. Arquitectura y seguridad | Diagramas **C4** (contexto, contenedores, componentes del backend) y lista de controles de seguridad aplicados. |
| 3. Tablero ágil | Product Backlog (HU-01..HU-08) en **GitHub Projects/Trello/Jira**; evidencia del **Sprint 0** (repo, arquitectura base, pipeline, entorno de despliegue) y del **Sprint 1** (HU-01..03). |
| 4. Repositorio | **README** con instrucciones y **declaración de uso de IA**; commits de **todos** los integrantes. |
| 5. Bitácora | **10 entradas** repartidas entre desarrollo, pruebas y pipeline. |
| 6. Despliegue | **Despliegue automático** a un entorno accesible (Render, Railway, Fly.io…) desde el pipeline + captura de una ejecución exitosa. |
| Calidad | Linter, **SAST** (Semgrep o SonarCloud), revisión de dependencias y **una revisión de código con IA sobre un pull request** (hallazgos corregidos vs. falsos positivos). |

### 4.6 Orden sugerido
1. Entrevistas + personas + mapas de empatía (en paralelo con M0b–M3).
2. Tablero con el backlog; registrar el Sprint 0 (lo ya hecho cuenta).
3. M1–M9 (Sprint 1) con la bitácora al día; trabajar con ramas y pull requests para que haya commits de todos.
4. Pipeline + despliegue + SAST + revisión con IA en un PR.
5. Parte 2 (TDD de RN-07, seguridad) y Parte 3 del taller.
6. README, C4 y ensayo de la defensa.
