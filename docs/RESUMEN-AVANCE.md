# Resumen de avance — Refuerza

Proyecto: **Refuerza**, plataforma de práctica personalizada para colegios de secundaria
(Proyecto Integrador, línea 2: "Plataforma de Apoyo al Aprendizaje y Práctica Personalizada").
Se construye siguiendo el **Taller de Desarrollo Asistido por IA** (guía de OpenCode,
adaptada a Claude Code en `GUIA-CLAUDE-CODE.md`).

**Estado al 2026-12-15:** `main` tiene 8 de las 9 historias de usuario, y la app está publicada en
https://refuerza.onrender.com. Solo queda la HU-07 (ver mi progreso), que no está empezada.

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

- El **estudiante** elige un tema (ej. Fracciones), responde 6 preguntas de opción múltiple y
  **ve al instante** si acertó, cuál era la correcta y la explicación. La dificultad (niveles 1–3)
  se adapta a su desempeño.
- El **docente** ve por curso y por tema qué estudiantes **necesitan refuerzo** (menos del 60 %
  de aciertos), sin corregir a mano.
- Datos de menores: solo nombre + inicial y un usuario; nada de datos reales; cada rol ve solo lo suyo.

- El docente también crea y publica ejercicios, crea las cuentas de sus estudiantes, reinicia
  contraseñas y anota observaciones privadas, que se guardan cifradas.

## 2. Dónde está cada cosa

El mapa de los documentos, y cómo correr la app y las pruebas, están en el [`README.md`](../README.md).

## 3. Historias de usuario

| Historia | Estado | Pull request |
|---|---|---|
| HU-01 Iniciar sesión | ✅ En `main` | #19 y #20 |
| HU-02 Practicar con retroalimentación inmediata | ✅ En `main` | #21 y #22 |
| HU-03 Ver quién necesita refuerzo | ✅ En `main` | #36 y #37 |
| HU-04 Dificultad adaptativa | ✅ En `main` | #38 |
| HU-05 Crear y publicar ejercicios | ✅ En `main` | #41 |
| HU-06 Crear cuentas de estudiantes | ✅ En `main` | #40 |
| HU-07 Ver mi progreso | ⬜ Sin empezar (prioridad *Could*) | — |
| HU-08 Observaciones privadas cifradas | ✅ En `main` | #39 |
| HU-09 Reiniciar la contraseña de un estudiante | ✅ En `main` | #40 |

## 4. Base técnica

| Tarea | Estado |
|---|---|
| Esqueleto, base de datos, semilla ficticia, validaciones y permisos (Sprint 0) | ✅ |
| CI con lint, pruebas, `npm audit`, build y Semgrep | ✅ |
| Despliegue automático en Render, solo si el CI de `main` pasa | ✅ |
| Docker Compose e imagen en GHCR | ✅ |
| Ensayo de rollback | Etiquetas `v1.0.0` y `v1.1.0` creadas. El ensayo está pendiente de comprobar: no hay registro |
| Pruebas | ✅ 661 del servidor y 196 de las pantallas pasan (detalle en [`qa-plan.md`](qa-plan.md) §13) |
| Riesgos de seguridad | ✅ De 14 riesgos, 13 están en Hecho y 1 aceptado, R-04 ([`security-plan.md`](security-plan.md)) |

## 5. Lo que falta

1. **Bitácora:** [`prompts-log.md`](prompts-log.md) tiene escritas las iteraciones 1 y 3. La 2 está a medias y de la 4 a la
   10 están vacías. La meta es 10, repartidas entre desarrollo, pruebas y pipeline.
2. **Pruebas:** los casos 42 y 50 del plan de pruebas, y las pruebas a mano (celular, teclado e internet lento).
3. **Confirmar con el docente** el umbral de 60 % y el aviso "Esta práctica no afecta tu nota".
4. **Decidir en equipo** quién hace las pruebas a mano y quién mantiene el registro de defectos.
5. **Demo:** hacer las prácticas de ejemplo después del último deploy ([`operaciones.md`](operaciones.md)).
6. **HU-07**, si queda tiempo.

## 6. Entregables del Proyecto Integrador

| Entregable | Dónde está | Estado |
|---|---|---|
| 1. Requisitos y Design Thinking | [`dominio.md`](dominio.md) | ✅ Requisitos. El Informe de Design Thinking no está en el repositorio: pendiente de comprobar |
| 2. Arquitectura y seguridad | [`arquitectura.md`](arquitectura.md) y [`security-plan.md`](security-plan.md) | ✅ |
| 3. Tablero ágil | GitHub Projects, capturas y retrospectivas | Pendiente de comprobar: no hay nada en el repositorio |
| 4. Repositorio | Código, [`README.md`](../README.md) y declaración de uso de IA | ✅ README. Pendiente: se piden commits de **todos** y hoy salen de una sola cuenta |
| 5. Bitácora (10 entradas) | [`prompts-log.md`](prompts-log.md) | ⏳ Incompleta |
| 6. Despliegue | https://refuerza.onrender.com | ✅ Pendiente de comprobar: captura del pipeline en verde |
| Calidad | ESLint, Semgrep y `npm audit` en el CI | ✅ Pendiente de comprobar: revisión con IA de un pull request |

## 7. Historia del proyecto

- **2026-12-10:** el kit se armó para "reservas de laboratorio" (LabReserva). Al revisar el Proyecto Integrador, el equipo
  cambió a la línea 2, práctica personalizada (commits `9ccd2db` y `e1abc7e`). Ese día se hizo también la base: datos,
  validaciones y permisos.
- **2026-12-11:** primera versión del plan de pruebas.
- **2026-12-12:** CI, despliegue en Render y arquitectura C4.
- **2026-12-14:** plan de seguridad, controles y pruebas de seguridad, Docker y operaciones.
- **2026-12-15:** historias HU-01, 02, 03, 04, 05, 06, 08 y 09, y cierre de la documentación.

La app de referencia del taller es MedApp. Al explorarla encontramos fallas que evitamos aquí: el registro aceptaba
`"role":"doctor"`, `JWT_SECRET` tenía un valor por defecto, el token duraba 7 días y `/health` no revisaba la base de datos.
