# Dominio — LabReserva (Reservas de Laboratorios)

> Documento de referencia del negocio. Claude Code debe leerlo **antes** de implementar
> o modificar cualquier servicio, modelo o endpoint. Si algo no está aquí, se pregunta
> al equipo: no se asume.

## 1. Descripción

LabReserva permite a los estudiantes de la universidad solicitar el uso de un
laboratorio (computación, redes, electrónica, etc.) en una fecha y franja horaria.
Un encargado de laboratorio revisa cada solicitud y la aprueba o la rechaza.

## 2. Actores y roles

| Rol (código) | Quién es | Qué puede hacer |
|---|---|---|
| `student` | Estudiante registrado | Ver laboratorios y su disponibilidad, crear solicitudes de reserva, ver **solo sus** reservas, cancelar **sus** reservas |
| `lab_manager` | Encargado de laboratorio | Ver todas las reservas, filtrar por estado/laboratorio/fecha, aprobar o rechazar solicitudes pendientes, crear y desactivar laboratorios |

- El registro público (`POST /auth/register`) **solo crea cuentas `student`**.
  Las cuentas `lab_manager` se crean por semilla (`db/seed.js`) o por otro `lab_manager`.
  (En MedApp cualquiera puede registrarse como `doctor`: aquí se corrige a propósito.)
- Un usuario tiene exactamente un rol.

## 3. Entidades

### Usuario (`users`)
| Campo | Tipo | Reglas |
|---|---|---|
| id | entero | PK |
| name | texto | obligatorio, 3–80 caracteres |
| email | texto | obligatorio, único, formato email |
| password_hash | texto | bcrypt; la contraseña en claro mínimo 8 caracteres |
| role | texto | `student` \| `lab_manager` |
| created_at | fecha-hora | automático |

### Laboratorio (`labs`)
| Campo | Tipo | Reglas |
|---|---|---|
| id | entero | PK |
| name | texto | obligatorio, único (ej. "Lab Redes 2") |
| location | texto | obligatorio (ej. "Bloque C, piso 3") |
| capacity | entero | 1–60 |
| is_active | booleano | por defecto `1`; un laboratorio inactivo no acepta reservas nuevas |

### Reserva (`reservations`)
| Campo | Tipo | Reglas |
|---|---|---|
| id | entero | PK |
| student_id | entero | FK a `users` (rol `student`) |
| lab_id | entero | FK a `labs` |
| date | texto | `YYYY-MM-DD` |
| start_time | texto | `HH:MM` |
| end_time | texto | `HH:MM` |
| attendees | entero | número de personas que usarán el laboratorio |
| purpose | texto | obligatorio, 5–200 caracteres |
| status | texto | `pending` \| `approved` \| `rejected` \| `cancelled` |
| rejection_reason | texto | obligatorio solo cuando `status = rejected` |
| reviewed_by | entero | FK a `users` (el `lab_manager` que decidió) |
| created_at / updated_at | fecha-hora | automáticos |

## 4. Constantes de negocio

Estas constantes deben existir con nombre en el código (`backend/src/utils/constants.js`
o similar). **Prohibido escribir estos números sueltos en la lógica.**

| Constante | Valor | Uso |
|---|---|---|
| `OPENING_TIME` | `07:00` | Hora mínima de inicio |
| `CLOSING_TIME` | `21:00` | Hora máxima de fin |
| `SLOT_MINUTES` | `30` | Las horas deben ser múltiplos de 30 min (07:00, 07:30, …) |
| `MIN_DURATION_MINUTES` | `30` | Duración mínima |
| `MAX_DURATION_MINUTES` | `180` | Duración máxima (3 h) |
| `MAX_DAYS_IN_ADVANCE` | `30` | No se reserva más allá de 30 días |
| `MAX_ACTIVE_RESERVATIONS_PER_STUDENT` | `3` | Reservas `pending` + `approved` futuras por estudiante |
| `MIN_HOURS_BEFORE_CANCEL` | `2` | Anticipación mínima para cancelar (ver RN-09) |
| `TIMEZONE` | `America/La_Paz` | Zona horaria para todas las comparaciones de fecha/hora |

## 5. Reglas de negocio

| ID | Regla | Error esperado |
|---|---|---|
| RN-01 | La fecha no puede ser pasada ni estar a más de `MAX_DAYS_IN_ADVANCE` días. Si la fecha es hoy, `start_time` debe ser posterior a la hora actual. | 400 |
| RN-02 | `start_time` ≥ `OPENING_TIME`, `end_time` ≤ `CLOSING_TIME`, `start_time` < `end_time`, ambas múltiplos de `SLOT_MINUTES`, duración entre `MIN_DURATION_MINUTES` y `MAX_DURATION_MINUTES`. | 400 |
| RN-03 | `attendees` debe ser ≥ 1 y ≤ `capacity` del laboratorio. | 400 |
| RN-04 | El laboratorio debe existir (404) y estar activo (400). | 404 / 400 |
| RN-05 | **No hay doble reserva:** una reserva nueva no puede solaparse con otra reserva `approved` del mismo laboratorio y fecha. Dos intervalos se solapan si `inicioA < finB` y `inicioB < finA` (que una termine 10:00 y otra empiece 10:00 **no** es solape). | 409 |
| RN-06 | Un estudiante no puede tener más de `MAX_ACTIVE_RESERVATIONS_PER_STUDENT` reservas `pending`/`approved` con fecha futura. | 409 |
| RN-07 | Solo un `lab_manager` aprueba o rechaza, y solo reservas en estado `pending`. Al **aprobar** se vuelve a verificar RN-05 contra las `approved` (pueden existir varias `pending` en conflicto; gana la primera que se aprueba). | 403 / 409 |
| RN-08 | Rechazar exige `rejection_reason` (5–200 caracteres). | 400 |
| RN-09 | Un estudiante solo puede cancelar **sus** reservas en estado `pending` o `approved`, y solo si faltan al menos `MIN_HOURS_BEFORE_CANCEL` horas para el inicio. *(Se implementa en la Parte 2 con `/tdd`.)* | 403 / 409 |
| RN-10 | Un estudiante solo puede ver y modificar **sus propias** reservas (anti-IDOR). Si pide una ajena: 403. | 403 |
| RN-11 | Las reservas no se borran: solo cambian de estado (trazabilidad). | — |

## 6. Diagrama de estados de una reserva

```mermaid
stateDiagram-v2
    [*] --> pending: student crea solicitud
    pending --> approved: lab_manager aprueba (RN-07, re-verifica RN-05)
    pending --> rejected: lab_manager rechaza con motivo (RN-08)
    pending --> cancelled: student cancela (RN-09)
    approved --> cancelled: student cancela con ≥ 2 h de anticipación (RN-09)
    rejected --> [*]
    cancelled --> [*]
    approved --> [*]
```

Transiciones **no permitidas** (responder 409): cualquier cambio desde `rejected` o
`cancelled`; aprobar/rechazar algo que no esté `pending`; cancelar dos veces.

## 7. Casos de uso

### CU-01 Registrarse e iniciar sesión (student)
- **Flujo normal:** el estudiante envía nombre, email y contraseña → se crea con rol `student` → recibe JWT.
- **Alternativos:** email repetido → 409; datos inválidos → 400; credenciales incorrectas en login → 401 (mismo mensaje para email inexistente y contraseña mala).

### CU-02 Consultar disponibilidad (student, lab_manager)
- **Flujo normal:** el usuario elige laboratorio y fecha → ve las franjas ocupadas (`approved`) del día.
- **Alternativos:** laboratorio inexistente → 404; fecha con formato inválido → 400.

### CU-03 Solicitar reserva (student)
- **Flujo normal:** elige laboratorio, fecha, hora inicio/fin, número de asistentes y propósito → se valida RN-01 a RN-06 → se crea en `pending`.
- **Alternativos:** horario fuera de rango (400), excede capacidad (400), laboratorio inactivo (400), choque con una aprobada (409), demasiadas reservas activas (409).

### CU-04 Revisar solicitudes (lab_manager)
- **Flujo normal:** el encargado lista las `pending` (filtro por laboratorio/fecha) → aprueba una → pasa a `approved`, se guarda `reviewed_by`.
- **Alternativos:** al aprobar, ya existe una aprobada que se solapa → 409 y la reserva sigue `pending`; rechaza sin motivo → 400; la reserva ya no está `pending` → 409.

### CU-05 Ver mis reservas (student)
- **Flujo normal:** lista sus reservas ordenadas por fecha, con filtro opcional por estado.
- **Alternativo:** intenta ver `/reservations/:id` de otro estudiante → 403.

### CU-06 Cancelar reserva (student) — Parte 2
- **Flujo normal:** cancela una reserva propia `pending` o `approved` con ≥ 2 h de anticipación → `cancelled`.
- **Alternativos:** reserva ajena → 403; faltan menos de 2 h → 409; ya cancelada/rechazada → 409.

### CU-07 Gestionar laboratorios (lab_manager)
- **Flujo normal:** crea un laboratorio o lo desactiva.
- **Alternativos:** nombre repetido → 409; capacidad fuera de rango → 400; un `student` lo intenta → 403.

## 8. Datos semilla (desarrollo)

| Usuario | Email | Contraseña | Rol |
|---|---|---|---|
| Ing. Carla Mendoza | carla.mendoza@labreserva.test | manager123 | lab_manager |
| Ana Quispe | ana.quispe@labreserva.test | student123 | student |
| Luis Mamani | luis.mamani@labreserva.test | student123 | student |

Laboratorios: "Lab Computación 1" (30), "Lab Redes 2" (20), "Lab Electrónica" (15, inactivo).
Las contraseñas semilla son **solo para desarrollo** y no deben usarse fuera de local.

## 9. Fuera de alcance (por ahora)

Reservas recurrentes, notificaciones por correo, reservas de equipos individuales,
múltiples encargados por laboratorio con permisos distintos.
