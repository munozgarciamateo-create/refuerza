# Plan de Pruebas — Refuerza

Proyecto: **Refuerza, una app para que estudiantes de secundaria practiquen y reciban ayuda a su ritmo**
Versión: **1.0** (cierre del proyecto)
Fecha: **2026-12-15**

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
- **La dificultad que se adapta:** que el nivel suba o baje según cómo responde el estudiante.
- **El panel del profesor:** ver a sus estudiantes y saber quién necesita refuerzo.
- **Las cuentas de los estudiantes:** que el profesor las cree en su curso y pueda reiniciar una contraseña olvidada.
- **Los ejercicios del profesor:** crearlos, revisarlos, publicarlos y archivarlos.
- **Las pantallas:** inicio de sesión, temas, práctica, resumen, panel y ejercicios del profesor.
- **La seguridad:** que no se pueda entrar con una sesión falsa ni ver datos de otros.
- **Que sea fácil de usar:** que funcione en un celular, con el teclado y con internet lento.
- **La revisión automática:** que GitHub corra todas las pruebas cada vez que subimos código.

### Lo que no vamos a probar por ahora

- **Crear temas y ver el progreso del estudiante (HU-07):** todavía no existen en la app.
- **Muchísimos usuarios al mismo tiempo:** es un proyecto académico, no lo necesitamos.
- **Datos reales de estudiantes:** nunca. Todas las pruebas usan datos inventados para cuidar a los menores.

## 3. Partes de la app que se prueban

| Parte | Qué hace | Dónde están sus pruebas |
|-------|----------|-------------------------|
| Base de datos | Guarda la información y rechaza datos incorrectos | `backend/tests/db.test.js` |
| Configuración | No deja encender la app si falta una clave o es débil | `config.test.js`, `security.test.js` |
| Validaciones y errores | Revisan lo que escribe la gente y responden siempre igual | `validators.test.js`, `errors.test.js`, `error.middleware.test.js` |
| Inicio de sesión y permisos (HU-01) | Cada persona entra con su cuenta y ve solo lo suyo | `auth.test.js`, `auth.service.test.js`, `auth.middleware.test.js` |
| Temas y práctica (HU-02) | Preguntas, respuestas, explicación y resumen | `topics.test.js`, `practice.test.js`, `practice.service.test.js` |
| Panel del profesor (HU-03) | Cursos, progreso y quién necesita refuerzo | `courses.test.js` |
| Dificultad que se adapta (HU-04) | Sube o baja el nivel | `difficulty.service.test.js`, `practice.service.test.js`, `practice.test.js` |
| Cuentas de estudiantes (HU-06 y HU-09) | Crear cuentas y reiniciar contraseñas | `students.test.js` |
| Observaciones privadas (HU-08) | Se guardan cifradas y solo las lee quien las escribió | `observations.test.js`, `encryption.test.js` |
| Ejercicios del profesor (HU-05) | Crear, editar, publicar y archivar | `exercises.test.js` |
| Salud y entrega de las pantallas | Avisa si la app está viva y sirve las pantallas en producción | `health.test.js`, `frontend.test.js` |
| Seguridad de todo lo anterior | Un grupo de pruebas por cada riesgo de `docs/security-plan.md` | `security.test.js` |
| Pantallas | Lo que ve cada persona en el navegador | `frontend/tests/` (detalle en la sección 4.3) |

## 4. Estrategia de pruebas

Probamos de lo más pequeño a lo más grande: primero cada pieza por separado y después todo junto.
Al lado de cada punto indicamos si **ya está hecho** o **cuándo** lo vamos a hacer.

### 4.1 Pruebas de cada pieza por separado (unitarias)

Revisamos funciones sueltas, sin abrir la app completa.

- **Ya está hecho:** las validaciones (por ejemplo, que una respuesta sea una opción válida), el cálculo
  del porcentaje de aciertos, cuándo un estudiante necesita ayuda, las reglas de la base de datos y la lógica de iniciar sesión, de practicar y de ver el progreso.
- **Ya está hecho (HU-04, RN-07):** `difficulty.service.test.js` revisa cuándo sube o baja el nivel, justo antes y
  justo en el límite, y los topes; `practice.service.test.js`, que el nivel nuevo se use en la siguiente pregunta y en la próxima práctica.

Cada prueba usa una base de datos de prueba que se crea y se borra sola, así ninguna prueba afecta a otra.

### 4.2 Pruebas de las piezas juntas (integración)

Simulamos que alguien usa la app: mandamos un pedido y revisamos que pase por todas las partes
y que la respuesta sea la correcta.

- **Ya está hecho:** que no se pueda entrar sin sesión o con una sesión falsa o vencida, que un estudiante
  no entre a lo del profesor, que los errores se muestren bien y que la app avise si la base de datos no responde. También iniciar sesión
  y practicar: la pregunta llega sin la respuesta y nadie usa la práctica de otro. Y el panel del profesor: nadie ve datos de otros cursos.
- **Ya está hecho (HU-06 y HU-09, `students.test.js` y `security.test.js`):** el estudiante entra con la cuenta que creó su
  profesor; después de un reinicio la contraseña anterior ya no sirve y la temporal sí; nadie crea cuentas ni reinicia
  contraseñas en un curso ajeno; hay un límite de reinicios; y nunca se devuelve la contraseña cifrada.

- **Ya está hecho (HU-05, `exercises.test.js` y `security.test.js`):** un ejercicio nuevo queda sin publicar; solo los
  publicados salen en la práctica; publicado ya no se edita; cada profesor usa solo los suyos; y los textos en su largo
  máximo caben en el límite de 5 KB.

### 4.3 Pruebas de las pantallas

Se prueban con Vitest y `@vue/test-utils` en `frontend/tests/`, sin llamadas reales al servidor
(axios se reemplaza por un doble de prueba) y solo con datos inventados.

- **Ya está hecho (HU-01b, inicio de sesión):**
  - `auth.store.test.js`: entrar guarda la sesión solo en `sessionStorage` (no en `localStorage`) y solo el
    token; un 401 no guarda nada; "Salir" borra todo; al recargar, el usuario se recupera con `/auth/me`.
  - `api.test.js`: cada pedido lleva `Authorization: Bearer`; un 401 con sesión la cierra y vuelve al inicio
    de sesión, pero el 401 del login no (así se ve "Credenciales inválidas").
  - `router.test.js`: sin sesión se va al inicio de sesión; el estudiante no entra a `/docente` ni el
    profesor a `/temas`; cada uno llega a su pantalla; un token rechazado cierra la sesión.
  - `LoginView.test.js`: muestra "Credenciales inválidas" (401) y "Demasiados intentos. Espera unos
    minutos." (429); un error de red muestra un mensaje simple sin detalles técnicos; un texto con HTML se
    muestra como texto (R-11); al entrar, cada rol llega a su pantalla.
- **Ya está hecho (HU-02b, práctica del estudiante):**
  - `StudentTopicsView.test.js`: los temas salen agrupados por materia, con el aviso "Esta práctica no afecta
    tu nota."; si ya había una práctica en curso (409 con `sessionId`), se continúa esa en vez de mostrar un error.
  - `PracticeView.test.js`: no se puede responder sin elegir ni enviar dos veces; la explicación aparece solo
    después de responder; resultado correcto e incorrecto; al recargar sale la misma pregunta; el resumen usa
    el total real (por ejemplo, 5 de 5); una práctica terminada (409) lleva al resumen; los errores se muestran
    sin detalles técnicos y un texto con HTML se muestra como texto (R-11).
  - `practice.utils.test.js`: orden de las materias, letras de las opciones y porcentaje redondeado.
- **Ya está hecho (HU-04, dificultad adaptativa):**
  - `PracticeView.test.js`: se ve el nivel del estudiante aunque la pregunta sea de otro nivel; al subir o bajar sale
    un aviso, también en la última respuesta; si el nivel no cambia, no hay aviso.
  - `practice.utils.test.js`: el texto del aviso al subir y al bajar.
- **Ya está hecho (mala señal, RNF-03):**
  - `router.test.js` y `App.test.js`: si al recargar no hay internet o el servidor falla, la sesión no se cierra;
    se ve "Sin conexión. Revisa tu internet e intenta de nuevo." y "Reintentar" vuelve a la misma pantalla.
    Solo un 401 cierra la sesión.
- **Ya está hecho (HU-03b, panel del profesor):**
  - `TeacherHomeView.test.js`: lista de sus cursos; al elegir uno se abren sus estudiantes; sin cursos lo dice
    con palabras; si no carga, "Reintentar" los vuelve a pedir.
  - `CourseProgressView.test.js`: los que necesitan refuerzo salen primero y se dice en qué temas ("Necesita
    refuerzo en Fracciones"); porcentaje y nivel por tema; "Sin práctica"; un 403 o 404 muestra un mensaje claro
    y no cierra la sesión; si se cambia de curso, se ignora la respuesta vieja; un nombre con HTML se muestra
    como texto (R-11) y no aparece ningún otro dato del estudiante (R-10).
  - `StudentPracticesView.test.js`: tema, aciertos, porcentaje, nivel y fecha de cada práctica; prácticas en curso
    y sin respuestas; un 403 muestra un mensaje claro y deja volver al curso.
  - `progress.utils.test.js`: el estado lo decide la API (59,5 % se ve como 60 % y aun así necesita refuerzo) y
    las fechas salen en hora de Bolivia.
  - `router.test.js` y `api.test.js`: solo el profesor entra a las pantallas nuevas y un 403 no cierra la sesión.
- **Ya está hecho (HU-06 y HU-09, cuentas de estudiantes):**
  - `CreateStudentView.test.js`: crea la cuenta sin pedir correo; marca el campo que hay que corregir; un usuario
    repetido (409) se explica y se conserva lo escrito; un doble envío crea una sola cuenta; un nombre con HTML se
    muestra como texto (R-11).
  - `StudentPracticesView.test.js`: reiniciar pide confirmación; la contraseña temporal se ve una sola vez, no se guarda en
    el navegador y desaparece al pasar a otro estudiante; los errores (403, 429, 500) se entienden.
  - `CourseProgressView.test.js` y `router.test.js`: el botón abre el formulario de ese curso y solo el profesor entra.

- **Ya está hecho (HU-08, observaciones privadas):**
  - `StudentObservations.test.js`: lista con fecha; guardar la pone primera y avisa; vacía no se envía; no se
    envía dos veces; si falla, no se pierde lo escrito; un texto con HTML se muestra como texto (R-11); no queda
    nada guardado en el navegador.
  - `StudentPracticesView.test.js`: si las observaciones no cargan, las prácticas se siguen viendo.

- **Ya está hecho (HU-05, ejercicios del profesor):**
  - `ExercisesView.test.js`: se ve el ejercicio completo, con la opción correcta dicha con palabras; cada estado ofrece solo
    sus acciones; publicar y archivar piden confirmación y se envían una sola vez; filtros por tema y estado.
  - `ExerciseFormView.test.js`: crear y editar; marca el campo que hay que corregir; si falla, no se pierde lo escrito; un
    ejercicio publicado o ajeno no se puede editar.
  - En las dos pantallas, un texto con HTML se muestra como texto (R-11).
  - `exercise.utils.test.js`, `router.test.js` y `TeacherHomeView.test.js`: los largos justo en el límite, solo el profesor
    entra, y el botón "Mis ejercicios".

### 4.4 Primero la prueba, después el código (TDD)

Para las funciones nuevas, primero escribimos la prueba, comprobamos que falla y recién después
escribimos el código. Así sabemos que la prueba de verdad revisa algo.
Así hicimos la dificultad que se adapta al estudiante (HU-04).

### 4.5 Pruebas de seguridad

- Revisar que no se pueda entrar con una sesión falsa o vencida.
- Revisar que nadie pueda ver o cambiar datos de otra persona.
- Revisar que no se pueda meter código dañino en los textos.
- **Ya está hecho:** las pruebas de los riesgos de `docs/security-plan.md` están en `backend/tests/security.test.js`. Falta
  probar una sesión falsa o vencida directamente en la práctica y en el panel (caso 42).
- **Ya está hecho (HU-08):** revisar que las observaciones del profesor estén cifradas en la base (R-13).
- Herramientas automáticas que buscan fallas de seguridad en nuestro código y en los paquetes que usamos.

### 4.6 Prueba de la app completa (propuesta)

Más adelante podríamos agregar una prueba que simule a una persona usando toda la app en el navegador:
el estudiante practica 6 preguntas y después el profesor ve su resultado.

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
| Revisar los paquetes que usamos | `npm audit --audit-level=high` (en `backend/` y en `frontend/`) |
| Revisar el estilo del código | `npm run lint` (en `backend/` y en `frontend/`) |

## 5. Herramientas

| Herramienta | Para qué la usamos |
|-------------|--------------------|
| Vitest | Corre todas las pruebas automáticas, del servidor y de las pantallas |
| Supertest | Simula pedidos a la API sin abrir un navegador |
| SQLite en memoria | Base de datos de prueba que se crea y se borra sola |
| `@vue/test-utils` y jsdom | Abren las pantallas de Vue dentro de la prueba, sin navegador |
| ESLint | Revisa el código; también prohíbe `v-html`, que abriría la puerta a código dañino (R-11) |
| `npm audit` | Busca fallas conocidas en los paquetes; con nivel alto o crítico, el CI falla |
| Semgrep | Busca fallas de seguridad en nuestro código |
| GitHub Actions (CI) | Corre todo lo anterior solo, en cada push y en cada pull request |

## 6. Lista de casos de prueba

Estas son las cosas que revisamos para saber si la app funciona bien.
En la última columna, **Sí** quiere decir que la prueba ya está hecha y funciona,
y **Falta** quiere decir que la vamos a hacer más adelante.

### 6.1 Que la información se guarde bien

| # | Qué revisamos | Qué debería pasar | ¿Ya está? |
|---|---------------|-------------------|-----------|
| 1 | Que la base de datos se arme bien | Se crea todo lo necesario para guardar la información | Sí |
| 2 | Que se carguen los datos de prueba | Aparecen los profesores, estudiantes, cursos y temas inventados, sin repetirse | Sí |
| 3 | Que los ejercicios de prueba estén bien hechos | Los 30 ejercicios tienen 4 opciones, una respuesta correcta y su explicación | Sí |
| 4 | Que las contraseñas estén protegidas | No se guardan tal cual, nadie las puede leer | Sí |
| 5 | Que no se guarden datos incorrectos | No se acepta, por ejemplo, un estudiante sin curso o un nivel que no existe | Sí |
| 6 | Que no se pueda responder dos veces la misma pregunta | La segunda respuesta se rechaza | Sí |
| 7 | Que un estudiante no tenga dos prácticas abiertas del mismo tema | La segunda se rechaza | Sí |

### 6.2 Que las reglas se cumplan

| # | Qué revisamos | Qué debería pasar | ¿Ya está? |
|---|---------------|-------------------|-----------|
| 8 | Que solo se pueda elegir una de las 4 opciones | Cualquier otra respuesta se rechaza | Sí |
| 9 | Que los ejercicios estén bien escritos | No se aceptan textos vacíos, demasiado cortos o largos, ni opciones repetidas | Sí |
| 10 | Que el nombre de usuario sea válido | Solo se aceptan nombres sencillos, como "ana.q" | Sí |
| 11 | Que el porcentaje de aciertos se calcule bien | Por ejemplo, 6 de 10 da 60 % | Sí |
| 12 | Que la app no se rompa si el estudiante no respondió nada | Muestra "sin dato" en lugar de un error | Sí |
| 13 | Que se detecte quién necesita ayuda | Con 60 % o más está bien; con menos, necesita refuerzo | Sí |
| 14 | Que no se redondee antes de decidir | Con 59,5 % necesita ayuda, aunque en pantalla se vea 60 % | Sí |

### 6.3 Que solo entre quien debe

| # | Qué revisamos | Qué debería pasar | ¿Ya está? |
|---|---------------|-------------------|-----------|
| 15 | Que no se pueda entrar sin iniciar sesión | La app no deja pasar | Sí |
| 16 | Que no se pueda entrar con una sesión falsa, cambiada o vencida | La app no deja pasar | Sí |
| 17 | Que un estudiante no entre a lo del profesor | La app no deja pasar | Sí |
| 18 | Que el profesor sí entre a lo suyo | Entra sin problema | Sí |

### 6.4 Que los errores se manejen bien

| # | Qué revisamos | Qué debería pasar | ¿Ya está? |
|---|---------------|-------------------|-----------|
| 19 | Que los errores se muestren siempre igual | Siempre un mensaje claro y del mismo tipo | Sí |
| 20 | Que un error no muestre información interna | Se ve un mensaje general, sin detalles técnicos | Sí |
| 21 | Que no se guarden datos privados al registrar errores | No quedan guardadas contraseñas ni sesiones | Sí |
| 22 | Que la app avise si está funcionando | Responde que todo está bien | Sí |
| 23 | Que la app avise si la base de datos falla | Avisa que hay un problema, sin dar detalles internos | Sí |
| 24 | Que solo nuestras pantallas puedan usar la app | Otras páginas no pueden conectarse | Sí |

### 6.5 Iniciar sesión

| # | Qué revisamos | Qué debería pasar | ¿Ya está? |
|---|---------------|-------------------|-----------|
| 25 | Que el profesor entre con su correo | Entra a su panel | Sí |
| 26 | Que el estudiante entre con su usuario | Entra a sus temas | Sí |
| 27 | Que no se entre con datos incorrectos | Muestra "Credenciales inválidas", sin decir qué dato falló | Sí |
| 28 | Que nadie pueda crearse una cuenta solo | No existe esa opción; las cuentas las crea el profesor | Sí |

### 6.6 Practicar

| # | Qué revisamos | Qué debería pasar | ¿Ya está? |
|---|---------------|-------------------|-----------|
| 29 | Que el estudiante pueda empezar a practicar un tema | Empieza la práctica | Sí |
| 30 | Que solo se ofrezcan temas con suficientes ejercicios | Los temas con pocos ejercicios no aparecen | Sí |
| 31 | Que la pregunta llegue sin la respuesta | El estudiante no puede ver la respuesta antes de contestar | Sí |
| 32 | Que no se pueda saltar una pregunta | Si pide otra, le vuelve a salir la misma | Sí |
| 33 | Que diga si acertó o no | Muestra "correcto" o "incorrecto", la respuesta correcta y la explicación | Sí |
| 34 | Que no se pueda responder dos veces | La segunda respuesta se rechaza | Sí |
| 35 | Que nadie use la práctica de otro | La app no deja pasar | Sí |
| 36 | Que la práctica termine sola | Al responder 6 preguntas se cierra y muestra el resultado | Sí |
| 37 | Que el profesor no pueda practicar | La app no deja pasar | Sí |

### 6.7 Panel del profesor

| # | Qué revisamos | Qué debería pasar | ¿Ya está? |
|---|---------------|-------------------|-----------|
| 38 | Que el profesor vea solo sus cursos | No aparecen cursos de otros profesores | Sí |
| 39 | Que vea primero a quién necesita ayuda | Los estudiantes con menos de 60 % salen arriba | Sí |
| 40 | Que se vea quién no ha practicado | Aparece como "sin práctica" | Sí |
| 41 | Que el estudiante no entre al panel | La app no deja pasar | Sí |

### 6.8 Seguridad

| # | Qué revisamos | Qué debería pasar | ¿Ya está? |
|---|---------------|-------------------|-----------|
| 42 | Que no se pueda entrar con una sesión falsa o vencida a la práctica ni al panel | La app no deja pasar | Falta |
| 43 | Que nadie pueda ver ni cambiar datos de otra persona | La app no deja pasar | Sí |
| 44 | Que no se pueda meter código dañino en los textos | Se rechaza o se guarda como texto normal, sin romper la app | Sí |

### 6.9 Pantallas

| # | Qué revisamos | Qué debería pasar | ¿Ya está? |
|---|---------------|-------------------|-----------|
| 45 | Que cada persona llegue a su pantalla | El estudiante ve sus temas y el profesor su panel | Sí |
| 46 | Que sin iniciar sesión te mande a iniciar sesión | Aparece la pantalla de inicio de sesión | Sí |
| 47 | Que la explicación aparezca después de responder | Antes de contestar no se ve; después, sí | Sí |
| 48 | Que el resumen final se vea bien | Muestra los aciertos, el porcentaje y el nivel | Sí |
| 49 | Que el panel no dependa solo de colores | Cada estado también se dice con palabras | Sí |
| 50 | Que toda la app funcione de principio a fin | El estudiante practica y el profesor ve su resultado | Falta |
| 51 | Que la pantalla de ingreso explique el error sin detalles técnicos | Muestra "Credenciales inválidas" o "Demasiados intentos", y si no hay internet, un mensaje simple | Sí |
| 52 | Que en las pantallas un estudiante no entre a lo del profesor ni al revés | Cada uno vuelve a su propia pantalla | Sí |
| 53 | Que la sesión no quede abierta en un celular prestado | Se guarda solo mientras la pestaña está abierta, y "Salir" la borra | Sí |
| 54 | Que una sesión vencida te devuelva al inicio de sesión | Se cierra la sesión y aparece la pantalla de inicio de sesión | Sí |
| 55 | Que los temas se vean ordenados por materia y con el aviso de la nota | Salen en Matemáticas, Lectura y Ciencias, con "Esta práctica no afecta tu nota." | Sí |
| 56 | Que se pueda seguir una práctica que quedó a medias | Al elegir el tema se abre esa misma práctica, sin mostrar un error | Sí |
| 57 | Que no se pueda responder sin elegir una opción | El botón "Responder" está desactivado hasta elegir | Sí |
| 58 | Que al recargar la página no se pierda la pregunta | Sale la misma pregunta; si la práctica ya terminó, sale el resumen | Sí |
| 59 | Que un error en la práctica se entienda | Muestra un mensaje simple, sin detalles técnicos, y deja reintentar o volver a temas | Sí |
| 60 | Que la mala señal no cierre la sesión | Muestra "Sin conexión" con el botón "Reintentar"; solo una sesión vencida vuelve al inicio de sesión | Sí |
| 61 | Que el profesor vea en qué temas necesita refuerzo cada estudiante | Lo dice con palabras, con el porcentaje y el nivel de cada tema | Sí |
| 62 | Que el profesor vea las prácticas de un estudiante | Muestra tema, aciertos, porcentaje, nivel y fecha; si está en curso, también lo dice | Sí |
| 63 | Que pedir un curso o estudiante ajeno se entienda | Muestra "No tienes permiso para ver esta información.", deja volver y no cierra la sesión | Sí |
| 64 | Que las fechas del panel salgan en hora de Bolivia | Una práctica hecha de noche aparece con el día correcto | Sí |
| 65 | Que el panel muestre solo el nombre del estudiante | No aparece ningún otro dato suyo, y un nombre con código se ve como texto | Sí |

### 6.10 Dificultad que se adapta

| # | Qué revisamos | Qué debería pasar | ¿Ya está? |
|---|---------------|-------------------|-----------|
| 66 | Que el nivel suba con 3 aciertos seguidos | Con 2 no cambia; con 3 sube un nivel | Sí |
| 67 | Que el nivel baje con 2 errores seguidos | Con 1 no cambia; con 2 baja un nivel | Sí |
| 68 | Que alternar aciertos y errores no cambie el nivel | Se queda en el mismo nivel | Sí |
| 69 | Que el nivel no se pase de los topes | No sube de Avanzado ni baja de Básico | Sí |
| 70 | Que la siguiente pregunta use el nivel nuevo | Es del nivel nuevo y llega sin la respuesta | Sí |
| 71 | Que la última respuesta también cuente | Cambia el nivel final, y la próxima práctica empieza ahí | Sí |
| 72 | Que se vea el nivel actual y se avise cuando cambia | Muestra el nivel con palabras y un mensaje al subir o bajar | Sí |

### 6.11 Observaciones privadas del profesor

| # | Qué revisamos | Qué debería pasar | ¿Ya está? |
|---|---------------|-------------------|-----------|
| 73 | Que el profesor escriba una observación y la vea en el detalle del estudiante | Aparece primera, con su fecha | Sí |
| 74 | Que el texto no se pueda leer en la base de datos | En la base solo está cifrado, y dos textos iguales se guardan distintos | Sí |
| 75 | Que nadie más las lea ni las escriba | Otro profesor o un estudiante no pasan (403) y no se guarda nada | Sí |
| 76 | Que no se acepten observaciones vacías o demasiado largas | Se rechazan; el máximo es 500 caracteres | Sí |
| 77 | Que se note si alguien cambió una observación en la base | No se muestra un texto falso: sale un error general, sin detalles | Sí |
| 78 | Que la app no encienda sin una clave de cifrado válida | Si falta o es corta, avisa cuál falta, sin mostrarla | Sí |
| 79 | Que un error al guardar no borre lo escrito | El texto sigue en el campo y sale un mensaje simple | Sí |

### 6.12 Cuentas de estudiantes

| # | Qué revisamos | Qué debería pasar | ¿Ya está? |
|---|---------------|-------------------|-----------|
| 80 | Que el profesor cree una cuenta en su curso | El estudiante puede entrar con ese usuario y esa contraseña | Sí |
| 81 | Que no se creen cuentas en el curso de otro profesor | La app no deja pasar y no se guarda nada | Sí |
| 82 | Que no se repita un usuario | Avisa que ya existe, también si dos cuentas se crean a la vez | Sí |
| 83 | Que se pidan solo los datos necesarios | No pide correo y rechaza un apellido completo | Sí |
| 84 | Que no se acepten contraseñas cortas | Con menos de 8 caracteres se rechaza | Sí |
| 85 | Que los correos de los profesores se guarden en minúsculas | Un correo con mayúsculas se corrige | Sí |
| 86 | Que reiniciar la contraseña funcione | La anterior ya no sirve y la temporal sí | Sí |
| 87 | Que la contraseña temporal se vea una sola vez | Después de "Ya la anoté" no vuelve a aparecer ni queda guardada en el navegador | Sí |
| 88 | Que nadie reinicie la contraseña de un estudiante ajeno | La app no deja pasar y la contraseña no cambia | Sí |
| 89 | Que no se puedan hacer reinicios sin límite | Después de 10 en 15 minutos hay que esperar; otro profesor no se ve afectado | Sí |
| 90 | Que nunca se muestre la contraseña cifrada | No aparece al crear la cuenta ni al reiniciar | Sí |

### 6.13 Ejercicios del profesor (HU-05)

| # | Qué revisamos | Qué debería pasar | ¿Ya está? |
|---|---------------|-------------------|-----------|
| 91 | Que el profesor cree un ejercicio | Queda sin publicar y ningún estudiante lo ve | Sí |
| 92 | Que no se acepten ejercicios mal hechos | Dice qué campo corregir y no guarda nada; también con uno más que el largo máximo | Sí |
| 93 | Que se pueda elegir un tema que aún no tiene ejercicios | Aparece en el formulario, aunque el estudiante todavía no lo vea | Sí |
| 94 | Que solo los publicados entren en la práctica | Un borrador nunca sale; al publicar el quinto, el tema se ofrece; al archivar uno, deja de ofrecerse | Sí |
| 95 | Que un ejercicio publicado no se pueda editar | Avisa que solo se edita sin publicar, y no cambia nada | Sí |
| 96 | Que no se salten los estados | No se publica dos veces, ni se archiva un borrador, ni se recupera un archivado | Sí |
| 97 | Que publicar y archivar pidan confirmación | Sin confirmar no pasa nada, y un doble clic se envía una sola vez | Sí |
| 98 | Que una pregunta ya entregada se pueda responder aunque se archive | La respuesta se acepta | Sí |
| 99 | Que nadie use los ejercicios de otro profesor | La app no deja verlos ni cambiarlos, y no salen en su lista | Sí |
| 100 | Que el estudiante no entre a los ejercicios ni vea la respuesta | La app no deja pasar, y la pregunta le llega sin la respuesta ni la explicación | Sí |
| 101 | Que un ejercicio con código se vea como texto | El enunciado, las opciones y la explicación no ejecutan nada | Sí |
| 102 | Que un error al guardar no borre lo escrito | Los textos siguen en el formulario y sale un mensaje simple | Sí |

**En resumen:** son **102 casos**. **100 ya están hechos** y funcionan. Faltan **2**:

- **Caso 42:** hoy se prueba que sin sesión no se entra a la práctica ni al panel, y que una sesión falsa o vencida se
  rechaza en `/api/auth/me` y en una app de prueba. Todas las rutas usan la misma revisión (`authenticate`), pero falta probarlo
  directamente en la práctica y en el panel.
- **Caso 50:** falta una prueba que recorra la app completa en el navegador.

> Un "caso" es una cosa que revisamos. Cada caso puede tener varias pruebas automáticas, por eso los números de la
> sección 13 son más grandes.

## 7. Datos de prueba

- **Todo es inventado.** Nunca usamos nombres, notas ni datos de estudiantes reales (RN-10).
- Los profesores, estudiantes, cursos, temas y 30 ejercicios de ejemplo están en `docs/dominio.md` §9.
- Las contraseñas y claves de las pruebas se generan al azar cada vez (`backend/tests/setup.js`). No hay ninguna escrita en el código.
- Cada archivo de pruebas del servidor usa su propia base en memoria. No toca la base de desarrollo ni la de la demo.
- En las pruebas de pantallas no hay llamadas reales al servidor: las respuestas son inventadas.
- Para probar ataques usamos textos conocidos, como `' OR '1'='1` y `<script>alert(1)</script>`.

## 8. Dónde corremos las pruebas

| Lugar | Qué se revisa | Datos |
|-------|---------------|-------|
| Computadora de cada uno | Todas las pruebas automáticas antes de subir cambios | Inventados, en memoria |
| GitHub Actions (CI) | Lint, pruebas, paquetes, armado de las pantallas y Semgrep | Inventados, en memoria |
| Docker Compose en local | Que la imagen completa encienda y responda | Semilla inventada, en un volumen |
| Render (https://refuerza.onrender.com) | Prueba rápida después de publicar (`docs/operaciones.md`) | Semilla inventada, se borra en cada reinicio |

Hace falta Node.js 22.22.2 o más nuevo de la versión 22, o 24.15 en adelante.

## 9. Cuándo empezamos y cuándo damos algo por terminado

**Empezamos a probar una historia cuando:**

- sus reglas están escritas en `docs/dominio.md` y sus rutas en `docs/api.md`,
- y el equipo aprobó el plan de trabajo.

**Una historia está terminada cuando:**

- cada regla tiene al menos una prueba, también de los casos en el límite,
- pasan el lint, las pruebas, la revisión de paquetes, el armado de las pantallas y Semgrep,
- el pull request se revisó y se juntó a `main`,
- y los documentos dicen lo mismo que el código.

**Paramos y arreglamos primero si:** falla una prueba de seguridad, alguien puede ver datos que no son suyos o el CI de
`main` está en rojo. Con el CI en rojo, la app no se publica.

## 10. Quién hace qué

| Tarea | Quién |
|-------|-------|
| Aprobar los planes y revisar los pull requests | El equipo |
| Escribir código y pruebas | El equipo, con ayuda de Claude Code |
| Correr las pruebas en cada cambio | GitHub Actions, de forma automática |
| Hacer las pruebas a mano (4.7) y anotar el resultado | **Pendiente:** decidir quién |
| Mantener el registro de defectos (sección 14) | **Pendiente:** decidir quién |

Equipo: Leandro Ayaviri, Augusto Guzman, Oscar Lopez, Mateo Muñoz García y Julian Arduz.

## 11. Calendario

Las fechas salen del historial de Git.

| Fecha | Qué se hizo |
|-------|-------------|
| 2026-12-10 | Primeras pruebas: base de datos, validaciones, permisos y errores |
| 2026-12-11 | Primera versión de este plan |
| 2026-12-12 | El CI empieza a correr las pruebas solo |
| 2026-12-14 | Pruebas de seguridad SE-01 a SE-04 y ensayo del CI en rojo (se quitó `helmet` a propósito) |
| 2026-12-15 | Pruebas de HU-01, 02, 03, 04, 05, 06, 08 y 09, y cierre de este plan |
| **Pendiente, sin fecha** | Casos 42 y 50, y pruebas a mano |

## 12. Riesgos de las pruebas

| Qué puede salir mal | Qué hacemos |
|---------------------|-------------|
| Las pruebas de pantallas usan respuestas inventadas: si la API cambia, podrían seguir pasando | `docs/api.md` es el contrato y se actualiza junto con el código. El caso 50 lo cubriría mejor |
| La IA escribe una prueba que pasa siempre y no revisa nada | Primero vemos fallar la prueba (TDD) y leemos cada prueba antes de aceptarla |
| Las herramientas avisan de problemas que no existen (falsos positivos) | Revisamos cada aviso; si es falso, lo anotamos en la sección 14 y, si hace falta, excluimos solo esa regla |
| La demo pierde sus datos al reiniciarse | Está explicado en `docs/operaciones.md`. No afecta a las pruebas automáticas |
| Un cambio de último momento rompe algo | No se junta a `main` si alguna prueba falla |

## 13. Resultados

Corridos el **2026-12-15** en una computadora del equipo, sobre el código del commit `f70a6eb` de `main`, que ya incluye la HU-05:

| Revisión | Resultado |
|----------|-----------|
| Pruebas del servidor | 661 de 661 pasan (20 archivos) |
| Pruebas de las pantallas | 196 de 196 pasan (17 archivos) |
| Lint del servidor y de las pantallas | Sin errores |
| Armado de las pantallas (`npm run build`) | Correcto |
| Revisión de paquetes (`npm audit --audit-level=high`) | Nada alto ni crítico. Quedan avisos moderados: 2 en `backend/` y 5 en `frontend/` |
| [CI en `main`](https://github.com/munozgarciamateo-create/refuerza/actions/runs/49637809444) para ese mismo commit | En verde: servidor, pantallas, Semgrep y despliegue |

**Pendiente de comprobar:**

- **Pruebas a mano (4.7):** no hay un registro de celular, teclado e internet lento.
- **Cobertura:** no medimos qué porcentaje del código recorren las pruebas, así que no damos un número.

## 14. Registro de defectos

Aquí anotamos lo que encontramos, también los avisos que resultaron falsos. Otros errores de la IA están en
`docs/prompts-log.md`.

| # | Qué pasó | Historia | Tipo | Qué hicimos | Qué lo cuida ahora | Estado |
|---|----------|----------|------|-------------|--------------------|--------|
| D-01 | Semgrep puso el CI en rojo con la regla `rate_limit_control`, en el límite de intentos de login | HU-01a | Falso positivo: la regla avisa que el límite **sí** existe | Excluimos solo esa regla, por su nombre exacto y con un comentario (`.github/workflows/ci.yml`, commit `26a637d`) | Las pruebas R-07 comprueban que el límite funciona | Cerrado |
| D-02 | En un tema con 5 ejercicios, la práctica decía "5 de 6": prometía una pregunta que no existía | HU-02a | Error de lógica: se usaba siempre el total de 6 | El total se calcula al empezar (6, o menos si el tema tiene menos ejercicios) y queda guardado en la práctica (RN-08, commit `a4e6743`) | `practice.service.test.js` ("Pregunta 5 de 5") y `PracticeView.test.js` | Cerrado |
| D-03 | Al recargar sin internet, o si el servidor fallaba, la app cerraba la sesión | Venía de HU-01b; se arregló en HU-02b | Error: la guardia del router trataba cualquier fallo como una sesión vencida | Solo un 401 cierra la sesión; en los otros casos sale "Sin conexión" y "Reintentar" (commit `212afda`) | `router.test.js` y `App.test.js` | Cerrado |
| D-04 | Semgrep puso el CI en rojo porque dos constantes parecían secretos | HU-06 y HU-09 | Falso positivo: eran la lista de letras para la contraseña temporal y un mensaje de error | Les cambiamos el nombre (`UNAMBIGUOUS_CHARACTERS` y `DUPLICATE_ACCOUNT_MESSAGE`), sin apagar ninguna regla (commit `7bcee7b`) | Semgrep sigue activo en cada push | Cerrado |

**Defectos abiertos conocidos:** ninguno anotado hasta hoy.
