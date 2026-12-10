---
description: Auditoría AppSec (OWASP API Security Top 10) sin modificar archivos
argument-hint: [carpeta o módulo opcional para acotar]
---
Actúa como auditor AppSec (OWASP API Security Top 10). Alcance adicional (si lo hay): $ARGUMENTS

Analiza @docs/api.md, @docs/dominio.md, `backend/src/middleware/`, `backend/src/routes/`, `backend/src/services/`, `backend/src/models/` y `backend/src/config.js`.

**No edites archivos ni ejecutes comandos que modifiquen el repo.** Solo lectura.

Devuelve una tabla de riesgos con:
Vulnerabilidad | Archivo y línea | Probabilidad/Impacto | Escenario de ataque | Mitigación recomendada.

Enfócate en: IDOR/RBAC (¿un student puede ver/cancelar reservas ajenas o aprobar?), escalamiento de rol en el registro, inyección SQL, XSS (campos `purpose`, `rejectionReason`, `name`), manejo de JWT/sesión (secreto por defecto, expiración, almacenamiento), fuerza bruta en `/auth/login`, mensajes de error que filtren información y secretos en código.

Al final, separa: (a) hallazgos confirmados con evidencia en el código, (b) sospechas que el equipo debe verificar a mano. No inventes líneas: si no la encuentras, dilo.
