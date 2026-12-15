---
description: Auditoría AppSec (OWASP API Security Top 10) sin modificar archivos
argument-hint: [carpeta o módulo opcional para acotar]
---
Actúa como auditor AppSec (OWASP API Security Top 10). Alcance adicional (si lo hay): $ARGUMENTS

Analiza @docs/api.md, @docs/dominio.md, `backend/src/middleware/`, `backend/src/routes/`, `backend/src/services/`, `backend/src/models/` y `backend/src/config.js`.

**No edites archivos ni ejecutes comandos que modifiquen el repo.** Solo lectura.

Devuelve una tabla de riesgos con:
Vulnerabilidad | Archivo y línea | Probabilidad/Impacto | Escenario de ataque | Mitigación recomendada.

Enfócate en: IDOR/RBAC (¿un `teacher` puede ver estudiantes o progreso de un curso ajeno? ¿un `student` puede ver o responder sesiones ajenas, o actuar como `teacher`?), fuga de `correctOption`/`explanation` antes de responder (en `/next`, `GET /practice-sessions/:id` o cualquier respuesta a `student`) y reintentos/saltos de pregunta (RN-05, RN-06), exposición de `passwordHash` o datos de menores (RN-10), inyección SQL, XSS (campos `statement`, `explanation`, `options`, `displayName`), manejo de JWT/sesión (secreto por defecto, expiración, almacenamiento, datos del estudiante en el payload), fuerza bruta en `/auth/login`, mensajes de error que filtren información y secretos en código.

Al final, separa: (a) hallazgos confirmados con evidencia en el código, (b) sospechas que el equipo debe verificar a mano. No inventes líneas: si no la encuentras, dilo.
