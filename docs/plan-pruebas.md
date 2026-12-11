# Plan de Pruebas — Refuerza

Proyecto: **Refuerza, una app para que estudiantes de secundaria practiquen y reciban ayuda a su ritmo**
Versión: **0.1** (borrador del Sprint 0)
Fecha: **2026-12-11**

Herramientas: Vue (pantallas), Node.js con Express (servidor), SQLite (base de datos),
Vitest y Supertest (pruebas automáticas) y GitHub Actions (revisión automática).

---

## 1. Objetivo

Con este plan queremos asegurarnos de que la app hace bien lo más importante:

- que el estudiante pueda practicar un tema y sepa al momento si acertó y por qué,
- que el profesor vea qué estudiantes necesitan más ayuda,
- y que nadie vea información que no le corresponde, porque los usuarios son menores de edad.

Lo que queremos lograr:

| # | Qué queremos lograr | Cómo lo revisamos |
|---|---------------------|-------------------|
| 1 | Cada regla de la app tiene al menos una prueba | Las reglas están en `docs/dominio.md` (RN-01 a RN-11) y cada prueba dice qué regla revisa |
| 2 | Cuando la app responde con un error, es el error correcto | Comparamos cada respuesta con lo que dice `docs/api.md` |
| 3 | Los casos en el límite funcionan bien | Por ejemplo: con 60 % de aciertos el estudiante está bien, pero con 59,5 % necesita ayuda. Y si todavía no respondió nada, la app no se rompe |
| 4 | El estudiante no ve la respuesta correcta antes de contestar | Una prueba revisa que la pregunta llegue sin la respuesta |
| 5 | Cada persona ve solo lo suyo | Un estudiante no puede ver las prácticas de otro, y un profesor no puede ver otros cursos |
| 6 | Los mensajes de error no muestran información interna | Una prueba revisa que no aparezcan datos técnicos ni contraseñas |
| 7 | Todas las pruebas pasan antes de juntar cambios | GitHub las corre solas cada vez que subimos código |

## 2. Alcance

### Lo que sí vamos a probar

- **La base de datos:** que se guarde bien la información y que no se acepten datos incorrectos.
- **Las reglas de la app:** por ejemplo, cuántas preguntas tiene una práctica o cuándo un estudiante necesita ayuda.
- **El inicio de sesión:** que cada persona entre con su usuario y vea solo lo que le toca según sea estudiante o profesor.
- **La práctica:** empezar una práctica, recibir una pregunta, responderla y ver si acertó, con la explicación.
- **El panel del profesor:** ver a sus estudiantes y saber quién necesita refuerzo.
- **Las pantallas:** inicio de sesión, temas, práctica, resumen y panel del profesor.
- **La seguridad:** que no se pueda entrar con una sesión falsa ni ver datos de otros.
- **Que sea fácil de usar:** que funcione en un celular, con el teclado y con internet lento.
- **La revisión automática:** que GitHub corra todas las pruebas cada vez que subimos código.

### Lo que no vamos a probar por ahora

- **Que la dificultad cambie según cómo le va al estudiante:** todavía no la construimos; la probaremos en el siguiente sprint.
- **Crear ejercicios, crear cuentas de estudiantes y otras funciones:** están planeadas para más adelante.
- **Muchísimos usuarios al mismo tiempo:** es un proyecto académico, no lo necesitamos.
- **Datos reales de estudiantes:** nunca. Todas las pruebas usan datos inventados para cuidar a los menores.

<!-- Pendiente: 3. Partes de la app que se prueban, 5. Herramientas y secciones 7 a 13. -->

## 4. Estrategia de pruebas

Probamos de lo más pequeño a lo más grande: primero cada pieza por separado y después todo junto.
Al lado de cada punto indicamos si **ya está hecho** o **cuándo** lo vamos a hacer.

### 4.1 Pruebas de cada pieza por separado (unitarias)

Revisamos funciones sueltas, sin abrir la app completa.

- **Ya está hecho:** las validaciones (por ejemplo, que una respuesta sea una opción válida), el cálculo
  del porcentaje de aciertos, cuándo un estudiante necesita ayuda y las reglas de la base de datos.
- **En el Sprint 1:** la lógica de iniciar sesión, practicar y ver el progreso.

Cada prueba usa una base de datos de prueba que se crea y se borra sola, así ninguna prueba afecta a otra.

### 4.2 Pruebas de las piezas juntas (integración)

Simulamos que alguien usa la app: mandamos un pedido y revisamos que pase por todas las partes
y que la respuesta sea la correcta.

- **Ya está hecho:** que no se pueda entrar sin sesión o con una sesión falsa o vencida, que un estudiante
  no entre a lo del profesor, que los errores se muestren bien y que la app avise si la base de datos no responde.
- **En el Sprint 1:** iniciar sesión, practicar y el panel del profesor, revisando que la pregunta llegue
  sin la respuesta y que nadie vea datos de otros.

### 4.3 Pruebas de las pantallas

En el Sprint 1 revisaremos, por ejemplo:

- que la explicación aparezca solo después de responder,
- que el resumen muestre bien los aciertos y el porcentaje,
- que en el panel del profesor aparezcan primero los estudiantes que necesitan ayuda,
- que cada persona llegue a su pantalla según sea estudiante o profesor.

### 4.4 Primero la prueba, después el código (TDD)

Para las funciones nuevas, primero escribimos la prueba, comprobamos que falla y recién después
escribimos el código. Así sabemos que la prueba de verdad revisa algo.
La primera vez lo haremos con la dificultad que se adapta al estudiante.

### 4.5 Pruebas de seguridad

- Revisar que no se pueda entrar con una sesión falsa o vencida.
- Revisar que nadie pueda ver o cambiar datos de otra persona.
- Revisar que no se pueda meter código dañino en los textos.
- Herramientas automáticas que buscan fallas de seguridad en nuestro código y en los paquetes que usamos.

### 4.6 Prueba de la app completa (propuesta)

Más adelante podríamos agregar una prueba que simule a una persona usando toda la app en el navegador:
el estudiante practica 10 preguntas y después el profesor ve su resultado.

### 4.7 Pruebas que hacemos nosotros a mano

- Después de publicar la app, revisar que funcione y que se pueda iniciar sesión.
- Intentar cosas raras, como saltarse preguntas o responder dos veces.
- Usarla desde un celular, solo con el teclado y con internet lento.

### 4.8 Revisión al final de cada sprint

Al terminar cada sprint revisamos que cada historia de usuario cumpla lo que prometimos en `docs/dominio.md`.

### 4.9 Cómo correr las pruebas

| Qué | Comando |
|-----|---------|
| Pruebas del servidor | `cd backend && npm test` |
| Pruebas de las pantallas | `cd frontend && npm test` |
| Revisar que las pantallas se armen bien | `cd frontend && npm run build` |
| Revisar los paquetes que usamos | `npm audit --audit-level=high` |

## 6. Lista de casos de prueba

Aquí están todas las pruebas, una por fila: qué revisamos, qué hacemos y qué debería pasar.

> **Estado:** **A** = ya existe y pasa (prueba automática) · **P** = planeada, todavía no existe.
>
> **Respuestas de la app:** `200`/`201` = todo bien · `400` = datos mal enviados ·
> `401` = no inició sesión o la sesión es falsa o vencida · `403` = no tiene permiso ·
> `404` = no existe · `409` = no se puede hacer en este momento · `500` = error inesperado ·
> `503` = la base de datos no responde.

### 6.1 Base de datos

| ID | Qué probamos | Qué hacemos | Qué debería pasar | Estado |
|----|--------------|-------------|-------------------|--------|
| BD-01 | Se crean las tablas | Arrancamos la base de datos vacía | Aparecen las 6 tablas | A |
| BD-02 | Las relaciones entre tablas están activas | Revisamos la configuración | Están activas | A |
| BD-03 | Se puede preparar la base dos veces | Creamos las tablas dos veces seguidas | No da error | A |
| BD-04 | Se cargan los datos de prueba | Cargamos los datos inventados | Hay 2 profesores, 3 estudiantes, 2 cursos y 2 temas | A |
| BD-05 | Cada tema tiene ejercicios suficientes | Contamos los ejercicios de "Fracciones" y "Ecuaciones lineales" | 5 ejercicios publicados por cada nivel | A |
| BD-06 | Los ejercicios de prueba están bien armados | Revisamos los 30 ejercicios | Todos tienen 4 opciones distintas, una respuesta correcta y su explicación | A |
| BD-07 | Las contraseñas no se guardan tal cual | Miramos cómo quedaron guardadas | Están protegidas, nunca escritas como texto normal | A |
| BD-08 | Cada estudiante está en su curso | Revisamos a los estudiantes de prueba | Cada uno tiene su curso | A |
| BD-09 | Los datos de prueba no se duplican | Cargamos los datos dos veces | Siguen siendo los mismos, sin repetidos | A |
| BD-10 | No se acepta un rol inventado | Guardamos un usuario con rol "admin" | La base de datos lo rechaza | A |
| BD-11 | Un estudiante siempre tiene curso | Guardamos un estudiante sin curso | La base de datos lo rechaza | A |
| BD-12 | No se aceptan materias o niveles inventados | Guardamos la materia "historia" o el nivel 4 | La base de datos lo rechaza | A |
| BD-13 | No se puede responder dos veces la misma pregunta (RN-06) | Guardamos dos respuestas a la misma pregunta en una práctica | La segunda se rechaza | A |
| BD-14 | Solo una práctica abierta por tema (RN-04) | Abrimos dos prácticas del mismo tema para el mismo estudiante | La segunda se rechaza; si la primera ya terminó, sí se permite | A |
| BD-15 | No hay respuestas sueltas | Guardamos una respuesta de una práctica que no existe | La base de datos la rechaza | A |
| BD-16 | Los datos de prueba se cargan solo si lo pedimos | Probamos el interruptor `SEED_DEMO_DATA` con "true" y otros valores | Solo "true" activa la carga | A |

### 6.2 Reglas y validaciones

| ID | Qué probamos | Qué hacemos | Qué debería pasar | Estado |
|----|--------------|-------------|-------------------|--------|
| REG-01 | La respuesta elegida es una opción válida (RN-06) | Probamos 0 y 3 | Se aceptan | A |
| REG-02 | No se aceptan respuestas fuera de las opciones | Probamos -1, 4, "1" (texto), 1,5 y vacío | Se rechazan | A |
| REG-03 | El nivel es 1, 2 o 3 | Probamos 0, 4, 1,5 y "2" (texto) | Se rechazan; 1, 2 y 3 se aceptan | A |
| REG-04 | El enunciado tiene el largo correcto (RN-02) | Probamos textos de 9, 10, 500 y 501 letras | 10 y 500 se aceptan; 9 y 501 se rechazan | A |
| REG-05 | No se aceptan textos vacíos | Probamos un enunciado solo con espacios | Se rechaza | A |
| REG-06 | No hay opciones repetidas | Probamos un ejercicio con dos opciones iguales | Se rechaza | A |
| REG-07 | La respuesta correcta es una de las opciones | Probamos -1, 4 y "1" (texto) | Se rechazan | A |
| REG-08 | Un ejercicio incompleto avisa todo lo que falta | Probamos un ejercicio vacío | Se listan todos los campos con error | A |
| REG-09 | El nombre de usuario tiene el formato correcto (RN-01) | Probamos "ana.q", "abc", mayúsculas, espacios y guiones | Solo se aceptan minúsculas, números, punto y guion bajo, de 4 a 20 letras | A |
| REG-10 | El porcentaje de aciertos se calcula bien | Probamos 6 de 10, 5 de 10, 2 de 3, 0 de 10 y 10 de 10 | Da 60, 50, 67, 0 y 100 | A |
| REG-11 | Sin respuestas no se rompe | Calculamos el porcentaje con 0 respuestas | Da "sin dato", sin error | A |
| REG-12 | Con 60 % exacto el estudiante está bien (RN-08) | Probamos 6 de 10 | No necesita refuerzo | A |
| REG-13 | Con menos de 60 % necesita ayuda (RN-08) | Probamos 5 de 10, 0 de 10 y 179 de 300 | Necesita refuerzo | A |
| REG-14 | Se compara el número exacto, sin redondear | Probamos 119 de 200 (59,5 %, se muestra como 60) | Sí necesita refuerzo | A |
| REG-15 | Cada tipo de error tiene su código | Creamos cada tipo de error | 400, 401, 403, 404 y 409, cada uno con su mensaje | A |

### 6.3 Acceso y errores de la app

| ID | Qué probamos | Qué hacemos | Qué debería pasar | Estado |
|----|--------------|-------------|-------------------|--------|
| ACC-01 | No se entra sin sesión | Pedimos una página protegida sin sesión | `401` | A |
| ACC-02 | No se entra con una sesión mal enviada | Mandamos la sesión con un formato incorrecto | `401` | A |
| ACC-03 | No se entra con una sesión cambiada | Modificamos los datos de la sesión | `401` | A |
| ACC-04 | No se entra con una sesión falsa | Usamos una sesión hecha con otra clave | `401` | A |
| ACC-05 | No se entra con una sesión sin firma | Usamos una sesión sin protección (`alg: none`) | `401` | A |
| ACC-06 | No se entra con una sesión vencida | Usamos una sesión que ya expiró | `401` | A |
| ACC-07 | No se aceptan sesiones con datos raros | Usamos una sesión con rol "admin" o sin usuario | `401` | A |
| ACC-08 | Un estudiante no entra a lo del profesor | Un estudiante pide una página de profesor | `403` | A |
| ACC-09 | Con el rol correcto sí entra | Un profesor pide una página de profesor | `200`, y la app solo guarda su número de usuario y su rol | A |
| ERR-01 | Los errores se muestran siempre igual | Provocamos errores 400, 403, 404 y 409 | Todos con el mismo formato y su mensaje | A |
| ERR-02 | Un error inesperado no muestra datos internos | Provocamos un error desconocido | `500` con un mensaje general, sin detalles técnicos | A |
| ERR-03 | Un pedido mal escrito no rompe la app | Mandamos datos mal escritos | `400` "JSON inválido" | A |
| ERR-04 | Una página que no existe | Pedimos una dirección inventada | `404`, sin repetir la dirección | A |
| ERR-05 | El registro de errores no guarda datos privados | Provocamos un error con contraseña y sesión | El registro no guarda contraseñas, sesiones ni datos enviados | A |
| SAL-01 | La app avisa que está funcionando | Pedimos `GET /api/health` | `200` y revisa de verdad la base de datos | A |
| SAL-02 | La app avisa si la base de datos falla | Simulamos que la base de datos no responde | `503`, sin mostrar el error interno | A |
| SAL-03 | La app tiene protecciones básicas | Revisamos las respuestas de la app | Tiene las cabeceras de seguridad y no dice qué tecnología usa | A |
| SAL-04 | Solo nuestras pantallas pueden usar la app | Pedimos desde nuestra página y desde otra | Nuestra página sí; otra página no | A |

### 6.4 Inicio de sesión (HU-01) — Sprint 1

| ID | Qué probamos | Qué hacemos | Qué debería pasar | Estado |
|----|--------------|-------------|-------------------|--------|
| SES-01 | El profesor entra con su correo | Correo y contraseña correctos | `200`, recibe su sesión | P |
| SES-02 | El estudiante entra con su usuario | Usuario y contraseña correctos | `200`, recibe su sesión | P |
| SES-03 | Contraseña incorrecta | Usuario correcto, contraseña mala | `401` "Credenciales inválidas" | P |
| SES-04 | Usuario que no existe | Usuario inventado | `401` con el mismo mensaje que SES-03, para no revelar qué usuarios existen | P |
| SES-05 | Faltan datos | Enviamos sin contraseña | `400` | P |
| SES-06 | Ver mis datos con sesión | Pedimos `/auth/me` con sesión | `200`, sin la contraseña | P |
| SES-07 | Ver mis datos sin sesión | Pedimos `/auth/me` sin sesión | `401` | P |
| SES-08 | Nadie se puede registrar solo (RN-01) | Intentamos registrarnos | `404`, no existe el registro | P |

### 6.5 Práctica (HU-02) — Sprint 1

| ID | Qué probamos | Qué hacemos | Qué debería pasar | Estado |
|----|--------------|-------------|-------------------|--------|
| PRA-01 | Solo se ofrecen temas con ejercicios suficientes | El estudiante pide la lista de temas | Solo aparecen temas con 5 o más ejercicios publicados | P |
| PRA-02 | El estudiante empieza una práctica | Elige un tema | `201`, la práctica queda abierta | P |
| PRA-03 | Tema sin ejercicios suficientes | Elige un tema con menos de 5 | `409` | P |
| PRA-04 | No se abren dos prácticas del mismo tema (RN-04) | Empieza otra del mismo tema | `409` y le indica cuál tiene abierta | P |
| PRA-05 | El profesor no practica | Un profesor intenta empezar una práctica | `403` | P |
| PRA-06 | La pregunta llega sin la respuesta | Pide la pregunta | Llega sin la respuesta correcta ni la explicación | P |
| PRA-07 | No se puede saltar una pregunta (RN-05) | Pide otra pregunta sin responder la actual | Recibe la misma pregunta | P |
| PRA-08 | Respuesta correcta | Responde bien | `200`, "correcto", con la explicación | P |
| PRA-09 | Respuesta incorrecta | Responde mal | `200`, "incorrecto", muestra la correcta y la explicación | P |
| PRA-10 | Respuesta fuera de las opciones | Responde con la opción 4 | `400` | P |
| PRA-11 | Responder otra pregunta que no es la actual | Responde un ejercicio distinto | `409` | P |
| PRA-12 | No se responde dos veces (RN-06) | Responde de nuevo la misma pregunta | `409` | P |
| PRA-13 | Nadie usa la práctica de otro (RN-09) | Un estudiante pide o responde la práctica de otro | `403` | P |
| PRA-14 | La práctica termina sola (RN-08) | Responde 10 preguntas | La práctica se cierra con su nivel y si necesita refuerzo | P |
| PRA-15 | No se sigue en una práctica terminada | Pide otra pregunta al terminar | `409` | P |
| PRA-16 | La práctica termina si no hay más preguntas | Se acaban los ejercicios del tema | La práctica se cierra sin error | P |

### 6.6 Panel del profesor (HU-03) — Sprint 1

| ID | Qué probamos | Qué hacemos | Qué debería pasar | Estado |
|----|--------------|-------------|-------------------|--------|
| PROF-01 | El profesor ve sus cursos | Pide sus cursos | `200`, solo los suyos | P |
| PROF-02 | Ve quién necesita refuerzo | Pide el avance de su curso en un tema | Aparecen primero los que necesitan refuerzo | P |
| PROF-03 | 60 % exacto aparece como "bien" | Un estudiante terminó con 6 de 10 | Estado "bien" | P |
| PROF-04 | Estudiante que no practicó | Un estudiante sin prácticas | Estado "sin práctica" | P |
| PROF-05 | No ve cursos de otro profesor (RN-09) | Pide el avance de un curso ajeno | `403` | P |
| PROF-06 | El estudiante no entra al panel | Un estudiante pide el avance de un curso | `403` | P |
| PROF-07 | Falta elegir el tema | Pide el avance sin tema | `400` | P |

### 6.7 Seguridad (Parte 2 del taller)

| ID | Qué probamos | Qué hacemos | Qué debería pasar | Estado |
|----|--------------|-------------|-------------------|--------|
| SE-01 | No se entra con una sesión vencida o cambiada | Usamos sesiones vencidas y modificadas en las rutas de práctica y del profesor | `401` | P |
| SE-02 | Nadie ve ni cambia datos de otro | Un estudiante usa la práctica de otro; un profesor pide un curso ajeno; un estudiante pide una ruta de profesor | `403` | P |
| SE-03 | No se puede meter código dañino | Mandamos textos con `' OR '1'='1` y `<script>alert(1)</script>` | Se rechazan o se guardan como texto normal, sin error `500` | P |

### 6.8 Pantallas (Sprint 1)

| ID | Qué probamos | Qué hacemos | Qué debería pasar | Estado |
|----|--------------|-------------|-------------------|--------|
| PAN-01 | Al iniciar sesión se guarda la sesión | Iniciamos sesión (respuesta simulada) | La app recuerda al usuario y su rol | P |
| PAN-02 | Una sesión vencida cierra todo | La app responde `401` | Se borran todos los datos de la sesión | P |
| PAN-03 | Sin sesión se va al inicio de sesión | Entramos a una pantalla protegida | Nos lleva a iniciar sesión | P |
| PAN-04 | Cada uno llega a su pantalla | Entra un estudiante y después un profesor | El estudiante ve sus temas; el profesor, su panel | P |
| PAN-05 | El estudiante no entra al panel del profesor | Un estudiante abre el panel | Lo regresa a su pantalla | P |
| PAN-06 | La explicación aparece después de responder | Mostramos una pregunta y respondemos | Antes no hay explicación; después, sí | P |
| PAN-07 | El resumen muestra bien los resultados | Terminamos una práctica | Se ven los aciertos, el porcentaje y el nivel | P |
| PAN-08 | El panel no depende solo de colores | Mostramos la tabla del profesor | Cada estado tiene texto, no solo color | P |
| PAN-09 | Toda la app de punta a punta | El estudiante practica y el profesor ve su resultado en el navegador | Funciona todo el recorrido | P |

**Resumen:** hay **49 casos ya automatizados** (base de datos, reglas, acceso y errores) y
**43 planeados** para el Sprint 1 y la Parte 2 (inicio de sesión, práctica, panel del profesor,
seguridad y pantallas).
