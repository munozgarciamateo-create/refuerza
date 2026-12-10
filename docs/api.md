# Contrato de la API — LabReserva

Base URL: `http://localhost:3001/api` · Formato: JSON · Fechas `YYYY-MM-DD`, horas `HH:MM`
(zona `America/La_Paz`). Reglas de negocio (RN-xx) en `docs/dominio.md`.

> Este contrato manda. Si el código y este archivo no coinciden, se corrige el código
> o se actualiza este archivo **en el mismo commit**, nunca se deja la diferencia.

## Convenciones

### Autenticación
Todas las rutas, salvo `/health`, `/auth/register` y `/auth/login`, requieren:
```
Authorization: Bearer <jwt>
```
El JWT contiene `{ sub: <userId>, role }`. (En la Parte 2 se puede migrar a cookie HttpOnly;
si se hace, actualizar esta sección.)

### Formato de error (único para toda la API)
```json
{ "error": "Mensaje legible en español", "details": [ { "field": "date", "message": "Formato inválido" } ] }
```
`details` es opcional (solo en errores de validación). **Nunca** se devuelve stack trace,
SQL ni mensajes internos de SQLite.

### Códigos de estado
| Código | Cuándo |
|---|---|
| 200 | Lectura o cambio de estado correcto |
| 201 | Recurso creado |
| 400 | Validación fallida (formato, rango, campos faltantes, RN-01..RN-04, RN-08) |
| 401 | Sin token, token inválido, manipulado o expirado; credenciales incorrectas |
| 403 | Autenticado pero sin permiso: rol incorrecto o recurso ajeno (RN-10) |
| 404 | Recurso inexistente o ruta no encontrada |
| 409 | Conflicto de negocio: email duplicado, solape (RN-05), límite (RN-06), transición de estado inválida |
| 429 | Demasiados intentos (rate limiting, Parte 2) |
| 500 | Error inesperado (mensaje genérico) |

### Objeto `Reservation` (respuesta)
```json
{
  "id": 12,
  "studentId": 2,
  "studentName": "Ana Quispe",
  "labId": 1,
  "labName": "Lab Computación 1",
  "date": "2026-12-15",
  "startTime": "09:00",
  "endTime": "10:30",
  "attendees": 12,
  "purpose": "Práctica de SQL — Base de Datos I",
  "status": "pending",
  "rejectionReason": null,
  "reviewedBy": null,
  "createdAt": "2026-12-10T14:20:00.000Z"
}
```
La API responde en **camelCase**; la base de datos usa **snake_case**. La conversión
se hace en `models/` (o en un mapper), nunca en `controllers/`.

---

## Salud

### `GET /health` — público
`200` → `{ "status": "ok", "db": "ok", "timestamp": "..." }`
`503` → `{ "status": "error", "db": "unreachable" }` si SQLite no responde.

## Autenticación

### `POST /auth/register` — público
```json
{ "name": "Ana Quispe", "email": "ana@uni.edu", "password": "minimo8chars" }
```
Siempre crea rol `student`; un campo `role` en el body se **ignora**.
`201` → `{ "token": "<jwt>", "user": { "id": 2, "name": "Ana Quispe", "email": "ana@uni.edu", "role": "student" } }`
Errores: `400` validación · `409` email ya registrado.

### `POST /auth/login` — público
```json
{ "email": "ana@uni.edu", "password": "minimo8chars" }
```
`200` → igual que register. `401` → `{ "error": "Credenciales inválidas" }` (mismo mensaje
si el email no existe o la contraseña es incorrecta).

### `GET /auth/me` — autenticado
`200` → `{ "user": { "id", "name", "email", "role" } }` · `401`.

## Laboratorios

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| GET | `/labs` | autenticado | Lista laboratorios activos (`lab_manager` puede pasar `?includeInactive=true`) |
| GET | `/labs/:id/availability?date=YYYY-MM-DD` | autenticado | Franjas ocupadas (`approved`) del día |
| POST | `/labs` | lab_manager | Crear laboratorio |
| PATCH | `/labs/:id` | lab_manager | Editar `name`, `location`, `capacity`, `isActive` |

### `GET /labs`
`200` → `{ "labs": [ { "id": 1, "name": "Lab Computación 1", "location": "Bloque A, piso 2", "capacity": 30, "isActive": true } ] }`

### `GET /labs/:id/availability?date=2026-12-15`
`200` →
```json
{ "labId": 1, "date": "2026-12-15", "openingTime": "07:00", "closingTime": "21:00",
  "busy": [ { "startTime": "09:00", "endTime": "10:30" } ] }
```
Errores: `400` fecha inválida · `404` laboratorio inexistente.

### `POST /labs` (lab_manager)
```json
{ "name": "Lab Redes 3", "location": "Bloque C, piso 3", "capacity": 20 }
```
`201` → `{ "lab": { ... } }` · `400` · `403` · `409` nombre repetido.

### `PATCH /labs/:id` (lab_manager)
Body parcial con cualquiera de `name`, `location`, `capacity`, `isActive`.
`200` → `{ "lab": { ... } }` · `400` · `403` · `404` · `409`.

## Reservas

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| POST | `/reservations` | student | Solicitar reserva (queda `pending`) |
| GET | `/reservations/mine` | student | Mis reservas (`?status=` opcional) |
| GET | `/reservations` | lab_manager | Todas (`?status=&labId=&date=` opcionales) |
| GET | `/reservations/:id` | dueño o lab_manager | Detalle |
| PATCH | `/reservations/:id/approve` | lab_manager | `pending` → `approved` |
| PATCH | `/reservations/:id/reject` | lab_manager | `pending` → `rejected` |
| PATCH | `/reservations/:id/cancel` | student dueño | `pending`/`approved` → `cancelled` (Parte 2) |

### `POST /reservations` (student)
```json
{ "labId": 1, "date": "2026-12-15", "startTime": "09:00", "endTime": "10:30",
  "attendees": 12, "purpose": "Práctica de SQL — Base de Datos I" }
```
`201` → `{ "reservation": { ...Reservation, "status": "pending" } }`

| Error | Código | Ejemplo de `error` |
|---|---|---|
| Campo faltante / formato | 400 | `"Datos inválidos"` + `details` |
| Fecha pasada o > 30 días (RN-01) | 400 | `"La fecha debe estar entre hoy y 30 días adelante"` |
| Horario fuera de rango / duración (RN-02) | 400 | `"El horario debe estar entre 07:00 y 21:00 en bloques de 30 minutos"` |
| Excede capacidad (RN-03) | 400 | `"El laboratorio admite como máximo 20 personas"` |
| Laboratorio inactivo (RN-04) | 400 | `"El laboratorio no está disponible"` |
| Laboratorio inexistente (RN-04) | 404 | `"Laboratorio no encontrado"` |
| Solape con aprobada (RN-05) | 409 | `"El laboratorio ya está reservado en ese horario"` |
| Límite de reservas activas (RN-06) | 409 | `"Alcanzaste el máximo de 3 reservas activas"` |
| Rol `lab_manager` intenta crear | 403 | `"No tienes permiso para esta acción"` |

### `GET /reservations/mine` (student)
`200` → `{ "reservations": [ ...Reservation ] }` ordenadas por `date`, `startTime` ascendente.

### `GET /reservations` (lab_manager)
`200` → `{ "reservations": [ ... ] }` · `403` si es `student`.

### `GET /reservations/:id`
`200` → `{ "reservation": { ... } }` · `403` si es de otro estudiante (RN-10) · `404`.

### `PATCH /reservations/:id/approve` (lab_manager)
Sin body. `200` → `{ "reservation": { ..., "status": "approved", "reviewedBy": 1 } }`
Errores: `403` · `404` · `409` no está `pending` · `409` solape con otra aprobada (RN-07).

### `PATCH /reservations/:id/reject` (lab_manager)
```json
{ "reason": "El laboratorio estará en mantenimiento" }
```
`200` → `{ "reservation": { ..., "status": "rejected", "rejectionReason": "..." } }`
Errores: `400` sin motivo (RN-08) · `403` · `404` · `409` no está `pending`.

### `PATCH /reservations/:id/cancel` (student dueño) — Parte 2
Sin body. `200` → `{ "reservation": { ..., "status": "cancelled" } }`
Errores: `403` ajena · `404` · `409` estado no cancelable · `409` faltan menos de 2 h (RN-09).

## Ejemplo rápido (curl)
```bash
TOKEN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"ana.quispe@labreserva.test","password":"student123"}' | jq -r .token)

curl -s http://localhost:3001/api/labs -H "Authorization: Bearer $TOKEN"
```
