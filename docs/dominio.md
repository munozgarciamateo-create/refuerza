# Dominio — Refuerza (práctica personalizada para colegios de secundaria)

> Documento de referencia del negocio. Claude Code debe leerlo **antes** de implementar
> o modificar cualquier servicio, modelo o endpoint. Si algo no está aquí, se pregunta
> al equipo: no se asume.
>
> **Estado:** las historias de usuario se validaron con el Informe de Design Thinking
> (entrevistas a 10 estudiantes y a un docente de Matemáticas). El docente está de acuerdo
> con el umbral de 60 % y con que la práctica no afecte la nota.

## 1. Problema y propuesta

**Problema (Proyecto Integrador, línea 2):** en cursos numerosos, el docente tiene poco tiempo
para dar práctica y retroalimentación individual, y los estudiantes con dificultades
(matemáticas, lectura, ciencias) no reciben refuerzo a su ritmo.

**Propuesta:** Refuerza permite al estudiante practicar ejercicios de un tema con
**retroalimentación inmediata** (correcto/incorrecto + explicación) y con una **dificultad que
se adapta** a su desempeño. El docente ve, por estudiante y por tema, quién **necesita
refuerzo**, sin tener que corregir a mano.

**Mejora educativa medible (para la defensa):** porcentaje de aciertos por tema a lo largo de
las sesiones y número de estudiantes marcados "necesita refuerzo" que dejan de estarlo.

## 2. Actores y roles

| Rol (código) | Quién es | Qué puede hacer |
|---|---|---|
| `teacher` | Docente de una materia | Ver los cursos que dicta y sus estudiantes, crear cuentas de estudiantes de su curso, crear/publicar/archivar ejercicios, ver el progreso de **sus** estudiantes y las alertas de refuerzo |
| `student` | Estudiante de secundaria (**menor de edad**) | Ver los temas, practicar, recibir retroalimentación, ver **su propio** progreso |

- **No hay registro público.** Las cuentas `teacher` se crean por semilla (o un administrador
  en el futuro). Las cuentas `student` las crea **su docente** (RN-01).
- Un usuario tiene exactamente un rol. Un estudiante pertenece a un solo curso.

## 3. Entidades

### Usuario (`users`)
| Campo | Tipo | Reglas |
|---|---|---|
| id | entero | PK |
| role | texto | `teacher` \| `student` |
| display_name | texto | obligatorio, 2–40 caracteres. Para estudiantes: **nombre + inicial del apellido** (minimización de datos) |
| email | texto | solo `teacher`; único; formato email; se guarda siempre en **minúsculas** |
| username | texto | solo `student`; único; 4–20 caracteres `[a-z0-9._]` |
| password_hash | texto | bcrypt; contraseña en claro mínimo 8 caracteres y máximo 72 bytes |
| course_id | entero | FK a `courses`; obligatorio si `student`, nulo si `teacher` |
| created_at | fecha-hora | automático |

No se guardan: fecha de nacimiento, CI, dirección, teléfono, correo ni foto de estudiantes.

### Curso (`courses`)
| Campo | Tipo | Reglas |
|---|---|---|
| id | entero | PK |
| name | texto | obligatorio (ej. "3ro de Secundaria A") |
| teacher_id | entero | FK a `users` (rol `teacher`) |

### Tema (`topics`)
| Campo | Tipo | Reglas |
|---|---|---|
| id | entero | PK |
| subject | texto | `math` \| `reading` \| `science` |
| name | texto | obligatorio, único por materia (ej. "Fracciones") |

### Ejercicio (`exercises`)
| Campo | Tipo | Reglas |
|---|---|---|
| id | entero | PK |
| topic_id | entero | FK a `topics` |
| level | entero | `MIN_LEVEL`..`MAX_LEVEL` |
| statement | texto | enunciado, 10–500 caracteres |
| options | texto (JSON) | arreglo de exactamente `OPTIONS_PER_EXERCISE` textos no vacíos y distintos, de hasta `OPTION_MAX_LENGTH` caracteres cada uno |
| correct_option | entero | índice 0..`OPTIONS_PER_EXERCISE - 1` |
| explanation | texto | retroalimentación que ve el estudiante después de responder, 10–120 caracteres (unas 3 líneas cortas en el celular) |
| status | texto | `draft` \| `published` \| `archived` |
| created_by | entero | FK a `users` (rol `teacher`): el autor, único que lo ve y lo cambia desde su panel |
| created_at / updated_at | fecha-hora | automáticos |

### Sesión de práctica (`practice_sessions`)
| Campo | Tipo | Reglas |
|---|---|---|
| id | entero | PK |
| student_id | entero | FK a `users` (rol `student`) |
| topic_id | entero | FK a `topics` |
| status | texto | `in_progress` \| `completed` |
| current_level | entero | nivel actual |
| current_exercise_id | entero | ejercicio entregado y aún no respondido (nulo si no hay) |
| correct_streak / wrong_streak | entero | rachas para la adaptación (RN-07) |
| answered_count / correct_count | entero | contadores |
| total_questions | entero | preguntas que tendrá la sesión: mínimo entre `PRACTICE_SESSION_SIZE` y los ejercicios publicados del tema al crearla; no cambia después (RN-08) |
| final_level | entero | nivel al terminar |
| needs_reinforcement | booleano | calculado al terminar (RN-08) |
| started_at / completed_at | fecha-hora | |

### Intento (`attempts`)
| Campo | Tipo | Reglas |
|---|---|---|
| id | entero | PK |
| session_id | entero | FK a `practice_sessions` |
| exercise_id | entero | FK a `exercises`; **UNIQUE(session_id, exercise_id)** |
| chosen_option | entero | 0..`OPTIONS_PER_EXERCISE - 1` |
| is_correct | booleano | |
| level_at_attempt | entero | |
| answered_at | fecha-hora | automático |

### Observación (`student_observations`)
| Campo | Tipo | Reglas |
|---|---|---|
| id | entero | PK |
| student_id | entero | FK a `users` (rol `student`) |
| teacher_id | entero | FK a `users` (rol `teacher`): quien la escribió y el único que la lee |
| ciphertext | bytes | texto cifrado con AES-256-GCM; en claro, 1–`OBSERVATION_MAX_LENGTH` caracteres |
| iv | bytes | 12 bytes aleatorios, distintos en cada registro |
| auth_tag | bytes | 16 bytes; detecta cualquier cambio en el registro |
| created_at | fecha-hora | automático |

## 4. Constantes de negocio

Deben existir con nombre en `backend/src/utils/constants.js`. **Prohibido escribir estos
números sueltos en la lógica.**

| Constante | Valor | Uso |
|---|---|---|
| `MIN_LEVEL` / `MAX_LEVEL` | `1` / `3` | Niveles de dificultad (ver `LEVEL_LABELS`) |
| `LEVEL_LABELS` | `1` Básico, `2` Intermedio, `3` Avanzado | Nombre del nivel para mostrarlo con palabras, no con números ("nivel 2" no se entendía) |
| `OPTIONS_PER_EXERCISE` | `4` | Opciones de cada ejercicio (opción múltiple) |
| `PRACTICE_SESSION_SIZE` | `6` | Preguntas por sesión (una sesión más corta aburre menos; Design Thinking) |
| `MIN_PUBLISHED_TO_PRACTICE` | `5` | Ejercicios publicados mínimos en un tema para poder practicarlo |
| `STREAK_TO_LEVEL_UP` | `3` | Aciertos seguidos para subir de nivel (RN-07) |
| `STREAK_TO_LEVEL_DOWN` | `2` | Errores seguidos para bajar de nivel (RN-07) |
| `REINFORCEMENT_THRESHOLD_PERCENT` | `60` | Por debajo de este % de aciertos la sesión marca "necesita refuerzo" |
| `EXPLANATION_MAX_LENGTH` | `120` | Largo máximo de la explicación: unas 3 líneas cortas en un celular (~40 caracteres por línea con letra de 16 px) |
| `OPTION_MAX_LENGTH` | `100` | Largo máximo de cada opción de respuesta (HU-05) |
| `MIN_PASSWORD_LENGTH` | `8` | Contraseñas (también las de la semilla: `SEED_*_PASSWORD`) |
| `MAX_PASSWORD_BYTES` | `72` | Largo máximo de una contraseña: bcrypt ignora lo que pase de ahí |
| `TEMP_PASSWORD_LENGTH` | `10` | Largo de la contraseña temporal que genera el servidor (HU-09) |
| `UNAMBIGUOUS_CHARACTERS` | minúsculas y dígitos, sin `0 o 1 l i` | Caracteres de la contraseña temporal: sin los que se confunden al copiarla a mano |
| `MAX_PASSWORD_RESETS_PER_TEACHER` | `10` cada 15 min | Reinicios de contraseña por docente, también los fallidos (R-14) |
| `STUDENT_DISPLAY_NAME_PATTERN` | nombre + inicial con punto | Forma de `display_name` de un estudiante: "Carla R." (RN-01) |
| `MIN_JWT_SECRET_LENGTH` | `32` | Largo mínimo de `JWT_SECRET`; si es menor, el servidor no arranca |
| `MAX_JWT_EXPIRES_IN_SECONDS` | `7200` (2 h) | Duración máxima del token (RNF-01); `JWT_EXPIRES_IN` mayor impide arrancar |
| `MAX_JSON_BODY_BYTES` | `5120` (5 KB) | Tamaño máximo del cuerpo JSON (RNF-03, R-05); si se supera responde 413 |
| `OBSERVATION_MIN_LENGTH` / `OBSERVATION_MAX_LENGTH` | `1` / `500` | Largo de una observación privada (HU-08) |
| `ENCRYPTION_KEY_BYTES` | `32` | Largo exacto de `OBSERVATIONS_ENCRYPTION_KEY` (AES-256); si no cumple, el servidor no arranca |
| `ENCRYPTION_IV_BYTES` / `ENCRYPTION_TAG_BYTES` | `12` / `16` | IV y etiqueta de AES-256-GCM |
| `CONFLICT_EXTRA_ALLOWED_FIELDS` | `sessionId` | Únicos campos extra que puede mostrar una respuesta 409 (R-06) |
| `SUBJECTS` | `math`, `reading`, `science` | Materias |

*(Valores propuestos por el equipo. El umbral de 60 % se consultó con un docente de Matemáticas, que está de acuerdo.)*

## 5. Reglas de negocio

| ID | Regla | Error esperado |
|---|---|---|
| RN-01 | Solo un `teacher` crea cuentas `student`, y solo en **sus** cursos. El `username` es único. Los datos del estudiante se limitan a nombre + inicial ("Carla R."; un apellido completo se rechaza) y `username`. Solo ese docente puede reiniciar la contraseña del estudiante. | 403 / 409 / 400 |
| RN-02 | Un ejercicio es válido si: tema existente, nivel en rango, enunciado de 10–500 caracteres, explicación de 10–`EXPLANATION_MAX_LENGTH` (120) caracteres, exactamente `OPTIONS_PER_EXERCISE` opciones no vacías, distintas y de hasta `OPTION_MAX_LENGTH` (100) caracteres, `correct_option` dentro del rango. Se revisa al crear, al editar y al publicar. | 400 / 404 |
| RN-03 | Estados de ejercicio: `draft → published → archived`. Solo se edita en `draft`. Solo los `published` aparecen en la práctica. `archived` es final. Cualquier otra transición → 409. Por eso un ejercicio ya respondido nunca se edita: se archiva y se crea otro. Una pregunta ya entregada se puede responder aunque se archive. | 409 |
| RN-04 | Para iniciar una sesión, el tema debe tener al menos `MIN_PUBLISHED_TO_PRACTICE` ejercicios publicados. Un estudiante tiene como máximo **una** sesión `in_progress` por tema. El nivel inicial es el `final_level` de su última sesión completada en ese tema, o `MIN_LEVEL` si no tiene. | 409 / 404 |
| RN-05 | **Siguiente pregunta:** un ejercicio `published` del tema, del `current_level`, que no se haya usado en la sesión. Si no queda ninguno en ese nivel, se usa el nivel más cercano disponible. La respuesta **nunca** incluye `correct_option` ni `explanation`. Si ya hay una pregunta pendiente, se devuelve la misma (no se "salta" preguntas pidiendo otra). | 409 si la sesión no está `in_progress` |
| RN-06 | **Responder:** solo el dueño de la sesión, solo la pregunta pendiente (`current_exercise_id`) y solo una vez. La respuesta devuelve `isCorrect`, `correctOption` y `explanation`. El intento es **inmutable**. | 403 / 409 / 400 |
| RN-07 | **Adaptación de dificultad:** `STREAK_TO_LEVEL_UP` aciertos seguidos → sube un nivel (máx. `MAX_LEVEL`); `STREAK_TO_LEVEL_DOWN` errores seguidos → baja un nivel (mín. `MIN_LEVEL`). Al cambiar de nivel, las dos rachas vuelven a 0. Un acierto corta la racha de errores y un error corta la de aciertos. Cuentan todas las respuestas de la sesión, también las de preguntas de otro nivel (RN-05) y la última, que puede cambiar el `final_level` (RN-08). Las rachas no pasan de una sesión a otra. | — |
| RN-08 | Al crear la sesión se guarda su total de preguntas: el mínimo entre `PRACTICE_SESSION_SIZE` y los ejercicios publicados del tema. La sesión pasa a `completed` al responder ese total o cuando no quedan ejercicios disponibles (por ejemplo, si se archivaron). Se guarda `final_level` y `needs_reinforcement = (aciertos / respondidas × 100) < REINFORCEMENT_THRESHOLD_PERCENT`. | — |
| RN-09 | **Anti-IDOR:** un `student` solo ve sus sesiones y su progreso; un `teacher` solo ve estudiantes de **sus** cursos y solo ve, edita, publica y archiva los ejercicios que **él creó**. Acceso a recurso ajeno → 403. | 403 |
| RN-10 | **Protección de menores:** solo datos ficticios en desarrollo y pruebas; la API nunca devuelve `password_hash`; los logs no registran respuestas ni nombres de estudiantes; las observaciones privadas del docente sobre un estudiante se guardan cifradas (AES-256-GCM) y solo las lee quien las escribió. | — |
| RN-11 | Nada se borra físicamente: los ejercicios se archivan y las sesiones e intentos se conservan (trazabilidad del progreso). | — |

## 6. Diagramas de estados

```mermaid
stateDiagram-v2
    direction LR
    state "Ejercicio" as E {
        [*] --> draft: teacher crea
        draft --> draft: teacher edita
        draft --> published: teacher publica (RN-02 válido)
        published --> archived: teacher archiva
        archived --> [*]
    }
```

```mermaid
stateDiagram-v2
    direction LR
    state "Sesión de práctica" as S {
        [*] --> in_progress: student inicia (RN-04)
        in_progress --> in_progress: pide pregunta (RN-05) / responde (RN-06, RN-07)
        in_progress --> completed: total respondido (máx. 6) o sin ejercicios (RN-08)
        completed --> [*]
    }
```

## 7. Historias de usuario (Product Backlog)

> Validadas con el Informe de Design Thinking (entrevistas a 10 estudiantes y a un docente).
> El docente está de acuerdo con el umbral de 60 %.

Prioridad MoSCoW. **Sprint 1 = HU-01, HU-02 y HU-03** (el incremento pequeño que pide el proyecto).

### HU-01 Iniciar sesión — *Must* — Sprint 1
Como **docente o estudiante**, quiero iniciar sesión con mi usuario, para ver solo lo que me corresponde.
- Dado un docente con email y contraseña correctos, cuando inicia sesión, entonces entra a su panel de docente.
- Dado un estudiante con `username` y contraseña correctos, cuando inicia sesión, entonces entra a sus temas.
- Dadas credenciales incorrectas, entonces ve "Credenciales inválidas" sin saber cuál dato falló (401).

### HU-02 Practicar con retroalimentación inmediata — *Must* — Sprint 1
Como **estudiante**, quiero practicar un tema y saber al instante si acerté y por qué, para reforzar a mi ritmo sin esperar la corrección del docente.
- Dado un tema con al menos 5 ejercicios publicados, cuando inicio práctica, entonces recibo la primera pregunta **sin** la respuesta correcta.
- Cuando respondo, entonces veo si acerté, cuál era la correcta y la explicación.
- No puedo responder dos veces la misma pregunta ni pedir otra pregunta para saltarme una.
- Al responder 6 preguntas veo mi resumen: aciertos, porcentaje y nivel alcanzado.
- Al terminar, puedo seguir practicando con una sesión nueva.
- La pantalla de temas muestra el aviso: **Esta práctica no afecta tu nota**.

### HU-03 Ver quién necesita refuerzo — *Must* — Sprint 1
Como **docente**, quiero ver por estudiante y por tema el porcentaje de aciertos y una alerta de "necesita refuerzo", para dedicar mi tiempo a quienes más lo necesitan.
- Veo solo los estudiantes de mis cursos (un estudiante de otro curso → 403).
- Un estudiante con última sesión del tema por debajo del 60 % aparece marcado "necesita refuerzo".
- El estudiante lleva una marca general "necesita refuerzo" si al menos uno de sus temas está marcado.
- Un estudiante sin sesiones aparece como "sin práctica".

### HU-04 Dificultad adaptativa — *Must* — Sprint 2 (Parte 2 del taller, con `/tdd`)
Como **estudiante**, quiero que la dificultad suba cuando acierto seguido y baje cuando fallo, para practicar a mi nivel. (RN-07)
- Dados 3 aciertos seguidos, cuando respondo el tercero, entonces subo un nivel y la siguiente pregunta es de ese nivel (si quedan, RN-05).
- Dados 2 errores seguidos, cuando respondo el segundo, entonces bajo un nivel.
- En Avanzado no subo más y en Básico no bajo más.
- Veo mi nivel actual con palabras (`LEVEL_LABELS`) en cada pregunta, aunque la pregunta sea de otro nivel.
- Cuando mi nivel cambia, veo un aviso junto a la explicación, con un tono amable si bajé.
- Si mi última respuesta completa una racha, también cambia mi nivel final, y la próxima práctica del tema empieza ahí.

### HU-05 Crear y publicar ejercicios — *Should* — Sprint 2
Como **docente**, quiero crear ejercicios sin publicar (`draft`), revisarlos y publicarlos, para adaptar la práctica a lo que avanzo en clase. (RN-02, RN-03, RN-09)
- Dado un tema existente, cuando guardo un ejercicio válido, entonces queda en `draft` y ningún estudiante lo ve.
- Dado un dato inválido, entonces veo qué campo corregir (400) y no se guarda nada.
- Dado un ejercicio en `draft`, puedo editarlo; cuando lo publico y confirmo, entra en las prácticas de ese tema, en todos los cursos.
- Dado un ejercicio publicado o archivado, no puedo editarlo (409). Uno publicado se puede archivar y deja de salir en las prácticas.
- Dado un ejercicio de otro docente, entonces recibo 403 y no cambia nada.
- Si al archivar el tema queda con menos de `MIN_PUBLISHED_TO_PRACTICE` publicados, deja de ofrecerse; la pantalla lo avisa antes de confirmar.
- Los temas son los que ya existen: crear temas no es parte de esta historia.

### HU-06 Crear cuentas de mis estudiantes — *Should* — Sprint 2
Como **docente**, quiero crear las cuentas de mis estudiantes con nombre + inicial y un usuario, para que puedan entrar sin usar correo personal. (RN-01)
- Dado un curso mío, cuando escribo nombre + inicial, usuario y contraseña inicial, entonces la cuenta se crea y el estudiante puede entrar.
- Dado un curso de otro docente, cuando intento crear una cuenta, entonces recibo 403 y no se guarda nada.
- Dado un usuario que ya existe (en cualquier curso), entonces veo un aviso y puedo escribir otro (409).
- Dados un apellido completo, un usuario inválido o una contraseña de menos de `MIN_PASSWORD_LENGTH` (8) caracteres, entonces veo qué campo corregir (400).
- En ningún paso se pide el correo del estudiante. Los correos de los docentes se guardan en minúsculas.

### HU-07 Ver mi progreso — *Could* — Sprint 3
Como **estudiante**, quiero ver mi porcentaje de aciertos por tema en el tiempo, para notar mi avance.

### HU-08 Observaciones privadas cifradas — *Could* — Sprint 3
Como **docente**, quiero anotar observaciones privadas de un estudiante, guardadas cifradas, para dar seguimiento sin exponer datos de un menor. (RN-10)
- Dado un estudiante de mi curso, cuando guardo una observación, entonces la veo en su detalle con la fecha, la más reciente primero.
- Dado un estudiante de otro curso, entonces recibo 403 y no se guarda nada.
- Una observación vacía o de más de `OBSERVATION_MAX_LENGTH` (500) caracteres da un error 400.
- En la base solo está el texto cifrado; el estudiante y los demás docentes no pueden leerla.
- No se edita ni se borra (RN-11).

### HU-09 Reiniciar la contraseña de un estudiante — *Should* — Sprint 2
Como **docente**, quiero reiniciar la contraseña de un estudiante de mi curso, para que pueda volver a entrar si la olvidó, sin pedirle un correo. (RN-01, RN-09)
- Dado un estudiante de mi curso, cuando reinicio su contraseña y confirmo, entonces el sistema genera una contraseña temporal, la veo **una sola vez** y se la entrego en clase.
- Dado un estudiante de otro curso, cuando intento reiniciar su contraseña, entonces recibo 403 y no cambia nada.
- Dados más de `MAX_PASSWORD_RESETS_PER_TEACHER` (10) reinicios en 15 minutos, entonces recibo 429 y no cambia nada.
- Dado un reinicio exitoso, cuando el estudiante inicia sesión, entonces la contraseña anterior ya no sirve y la nueva sí.
- La contraseña temporal aparece solo en la respuesta del reinicio. Se guarda únicamente con bcrypt, no se puede volver a consultar y nunca se escribe en los logs.
- En ningún paso se le pide correo al estudiante.

## 8. Requisitos no funcionales

| ID | Requisito |
|---|---|
| RNF-01 Seguridad | Autenticación JWT con expiración corta, autorización por rol en cada endpoint, anti-IDOR (RN-09), contraseñas con bcrypt, SQL parametrizado, cabeceras de seguridad y límite de intentos de login. |
| RNF-02 Privacidad de menores | Minimización de datos (§3), solo datos ficticios fuera de producción, nada de datos reales en prompts de IA, cifrado de observaciones (RN-10). |
| RNF-03 Conectividad limitada | Cada pregunta y respuesta es una petición pequeña (< 5 KB). El frontend carga en un celular de gama baja con 3G; sin librerías pesadas ni imágenes obligatorias. |
| RNF-04 Accesibilidad | Diseño mobile-first, texto legible (≥ 16 px), botones grandes, contraste AA, navegable con teclado, mensajes en español claro. |
| RNF-05 Calidad | Pruebas automatizadas de cada regla RN; pipeline en verde antes de integrar a `main`. |

## 9. Datos semilla (desarrollo) — **todos ficticios**

| Usuario | Login | Contraseña | Rol | Curso |
|---|---|---|---|---|
| Prof. Rosa Vargas | rosa.vargas@refuerza.test | `$SEED_TEACHER_PASSWORD` | teacher | 3ro de Secundaria A |
| Prof. Jorge Paz | jorge.paz@refuerza.test | `$SEED_TEACHER_PASSWORD` | teacher | 4to de Secundaria B |
| Ana Q. | `ana.q` | `$SEED_STUDENT_PASSWORD` | student | 3ro A |
| Luis M. | `luis.m` | `$SEED_STUDENT_PASSWORD` | student | 3ro A |
| Sofía C. | `sofia.c` | `$SEED_STUDENT_PASSWORD` | student | 4to B |

Temas: Matemáticas → "Fracciones" y "Ecuaciones lineales". Cada uno con **5 ejercicios
publicados por nivel** (15 por tema), de opción múltiple, con explicación.
Las contraseñas semilla son **solo para desarrollo local**: se definen en `backend/.env`
(`SEED_TEACHER_PASSWORD`, `SEED_STUDENT_PASSWORD`; ver `.env.example`) y nunca se escriben en el código.
Si `SEED_DEMO_DATA=true` y falta alguna, el servidor no arranca.

## 10. Fuera de alcance (por ahora)

Ejercicios de respuesta abierta, recomendaciones con IA dentro de la app, acceso de padres
o tutores, notificaciones, modo sin conexión completo, varios docentes por curso.