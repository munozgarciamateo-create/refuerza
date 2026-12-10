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
| Tu proyecto (repo Git) | `~/Desktop/refuerza` |
| Guía del taller adaptada a Claude Code | `GUIA-CLAUDE-CODE.md` |
| Reglas del proyecto | `AGENTS.md` (Claude lo carga vía `CLAUDE.md`) |
| Negocio, historias de usuario, RNF | `docs/dominio.md` |
| Contrato de la API | `docs/api.md` |
| Prompts por sprint e historia | `docs/prompts-parte1.md` |
| Bitácora de prompts | `docs/prompts-log.md` |

## 3. Lo que ya está hecho ✅

**Taller 1.1 — Explorar MedApp**
- Node.js y Claude Code instalados; MedApp clonado y corriendo (`localhost:3001` y `:5173`).
- Leídos los capítulos 2, 5 y 6 de la guía de IA.
- Hallazgos de seguridad en MedApp (útiles para la Parte 2 y la defensa): el registro acepta
  `"role":"doctor"`; `JWT_SECRET` con valor por defecto; token de 7 días; `/health` no revisa la BD.

**Taller 1.2 — Kit de contexto** → commit `3d53ba5`.

**Sprint 0 (en curso)**
- Claude Code preparado: `/add-dir ../medapp`, auto-memory apagada, plan mode + aprobación manual.
- M0 esqueleto → `aa07b35`. Actualización vite 8 / vitest 5 por `npm audit` → `0fab179`.
- Cambio de dominio a Refuerza → `9ccd2db`. M0b renombrar en el código → `e1abc7e`.
- Carpeta renombrada a `~/Desktop/refuerza`.

**Bitácora:** iteración 1 escrita; iteración 2 por escribir.

## 4. Plan de trabajo (por sprints)

Decisión del equipo (2026-12-10): en lugar de construir capa por capa (M1–M9), se trabaja
como pide el Proyecto Integrador:
- **Sprint 0** = base técnica que no depende de las entrevistas, **incluidos pipeline y despliegue**.
- **Sprint 1** = una historia de usuario a la vez, de punta a punta, en su rama con pull request.
- Dentro de cada historia se mantiene **un prompt por capa** (taller: "módulo por módulo").

Prompts de todo en `docs/prompts-parte1.md`.

### Sprint 0 — preparación (sin entrevistas)
| Tarea | Estado |
|---|---|
| M0 / M0b esqueleto y renombre | ✅ |
| S0-1 Base de datos + semilla ficticia | ⏳ ahora |
| S0-2 Utilidades | |
| S0-3 Middleware + `/health` real | |
| S0-4 Repo en GitHub + colaboradores | |
| S0-5 Pipeline CI (tests, ESLint, `npm audit`, Semgrep) | |
| S0-6 Despliegue automático del esqueleto | |
| S0-7 C4 + tablero (GitHub Projects) con el backlog | |

**En paralelo:** entrevistas a docentes y estudiantes de secundaria → User Personas y mapas de empatía →
ajustar historias, constantes y RNF de `docs/dominio.md`.

### Sprint 1 — incremento (después de las entrevistas)
| Historia | Rama |
|---|---|
| HU-01 Iniciar sesión | `feature/hu-01-login` |
| HU-02 Practicar con retroalimentación inmediata | `feature/hu-02-practica` |
| HU-03 Ver quién necesita refuerzo | `feature/hu-03-panel-refuerzo` |

Cada error real de la IA → una entrada en `docs/prompts-log.md` (meta: 10, entre desarrollo, pruebas y pipeline).

### Después (Taller Partes 2 y 3 / Sprint 2)
- `/tdd` para **RN-07 (dificultad adaptativa, HU-04)**; `docs/qa-plan.md` con bitácora de defectos.
- `/audit-sec` + matriz de 6+ amenazas en `docs/security-plan.md` (IDOR entre cursos, filtrar la
  respuesta correcta, fuerza bruta en login, XSS en enunciados, JWT, datos de menores); hardening con
  `security.test.js`; "Guardrails de Seguridad" en `AGENTS.md`.
- Docker + GHCR (`docker.yml`), `docs/operaciones.md` (smoke test, rollback `v1.1.0 → v1.0.0`),
  mantenimiento cruzado con otro equipo.

### Entregables del Proyecto Integrador — dónde sale cada uno
| Entregable | Sale de |
|---|---|
| 1. Requisitos y Design Thinking | Entrevistas + personas + mapas de empatía + `docs/dominio.md` (HU, RNF) |
| 2. Arquitectura y seguridad | S0-7 `docs/arquitectura.md` (C4) + `docs/security-plan.md` |
| 3. Tablero ágil | S0-7 GitHub Projects + capturas del Sprint 0 y del Sprint 1 + retrospectivas |
| 4. Repositorio | Repo con commits de **todos** + **README** con instrucciones y declaración de uso de IA |
| 5. Bitácora (10 entradas) | `docs/prompts-log.md` |
| 6. Despliegue | S0-6 URL pública + captura del pipeline en verde |
| Calidad | S0-5 (ESLint, Semgrep, `npm audit`) + **revisión con IA de un pull request** (hallazgos corregidos vs. falsos positivos) |
