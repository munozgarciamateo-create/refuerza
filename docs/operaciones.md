# Operaciones — Refuerza

Guía corta para levantar Refuerza con Docker, comprobar que funciona después de un despliegue y
volver a una versión anterior si algo sale mal. Todos los datos de la demo son ficticios.

**Palabras que vas a ver:**
- **Imagen:** una "caja" con la app lista para correr (API + frontend). Se construye con el `Dockerfile`.
- **Etiqueta (tag):** el nombre de una versión de la imagen, por ejemplo `v1.1.0`, `latest` o `sha-1a2b3c4`.
- **GHCR:** GitHub Container Registry, el lugar de GitHub donde guardamos las imágenes:
  `ghcr.io/munozgarciamateo-create/refuerza`.
- **Volumen:** una carpeta que Docker guarda aparte del contenedor. Ahí vive la base SQLite para
  que no se borre al reiniciar o al cambiar de versión.
- **Smoke test:** una prueba rápida para ver si la app "enciende" después de desplegar.
- **Rollback:** volver a la versión anterior que funcionaba.

## De dónde salen las imágenes

El workflow `.github/workflows/docker.yml` publica una imagen en GHCR:
- en cada push a `main` → etiquetas `latest` y `sha-<commit>`;
- en cada etiqueta de Git `v*` (por ejemplo `git tag v1.1.0 && git push origin v1.1.0`) → etiqueta `v1.1.0`.

**¿Por qué una sola imagen y no dos (`-backend` y `-frontend`)?** Porque el backend sirve el frontend ya construido desde el mismo contenedor.
El `Dockerfile` arma las pantallas con Vite, las copia a la imagen final y Express las entrega (variable `FRONTEND_DIST`).
Así todo usa el mismo dominio, sin CORS, y hay una sola versión que publicar o revertir.

## Levantar con Docker Compose

1. Copia el ejemplo de variables y llénalo (el archivo `.env` **nunca** se sube a Git):
   ```bash
   cp .env.example .env
   ```
   Pon una `JWT_SECRET` de al menos 32 caracteres, una `OBSERVATIONS_ENCRYPTION_KEY` (32 bytes en base64, el
   comando está en `.env.example`) y contraseñas de demo de al menos 8. Si falta
   alguna, el servidor no arranca a propósito.
2. Descarga la imagen de la versión que dice `REFUERZA_TAG` y levántala en segundo plano:
   ```bash
   docker compose pull
   docker compose up -d
   ```
   ¿Quieres probar tu código local sin pasar por GHCR? Usa `docker compose up -d --build`.
3. Revisa el estado. Después de unos 20 segundos debe decir `healthy`:
   ```bash
   docker compose ps
   docker compose logs -f refuerza
   ```
4. Abre http://localhost:3001.

> **`TRUST_PROXY_HOPS` (límite de intentos de login, R-07).** Dice cuántos proxies hay delante del
> servidor, para saber la IP real de cada visitante. Vacío o `0` en local y en Docker Compose (se abre
> directo en el puerto 3001); `1` en Render, ya puesto en `render.yaml`, porque Render tiene un proxy
> delante. Si en Render quedara en `0`, todas las visitas parecerían venir de la misma IP (la del proxy)
> y el límite por IP bloquearía a todos a la vez. Si se pone **más** alto que los proxies reales, cualquiera
> podría inventar su IP con la cabecera `X-Forwarded-For` y saltarse el límite. Un valor que no sea un
> entero ≥ 0 impide arrancar.

> **`OBSERVATIONS_ENCRYPTION_KEY` (cifrado de observaciones, R-13).** Guárdala en un lugar seguro, aparte de las
> copias de la base. Si se pierde o se cambia, las observaciones ya guardadas no se pueden leer. En Render la genera
> la plataforma (`generateValue` en `render.yaml`): sincroniza el Blueprint **antes** de desplegar la primera versión
> que la usa, o el servidor no arrancará.

Para apagar: `docker compose down`. Los datos siguen en el volumen `refuerza-data`.
`docker compose down -v` **borra** el volumen y con él la base de datos.

## Smoke test después de desplegar

Llama a la ruta de salud. Revisa de verdad la base SQLite y responde 200 si todo está bien:

```bash
# Render (producción)
curl -fsS https://refuerza.onrender.com/api/health

# Local (Docker Compose)
curl -fsS http://localhost:3001/api/health
```

- **Bien:** el comando muestra la respuesta JSON y termina sin error.
- **Mal:** `curl` muestra un error (`-f` hace que falle con 4xx/5xx). Mira los logs: en Render en
  **Logs** del servicio; en local con `docker compose logs refuerza`.
- **Ojo con Render gratis:** si nadie visitó la app en ~15 min, el servicio está dormido. La primera
  llamada puede tardar cerca de 1 minuto. Si falla por tiempo, repite una vez antes de alarmarte.

Después del health, abre la app en el navegador e inicia sesión con una cuenta de demo.

## Límite del plan gratis de Render: los datos se borran

En el plan gratis, el disco de Render es temporal. La base SQLite vuelve a empezar desde la semilla ficticia cada vez que:

- se publica una versión nueva (deploy) o se hace un rollback,
- el servicio se reinicia,
- o el servicio **se duerme**, después de unos 15 minutos sin visitas ([documentación de Render](https://render.com/docs/free)).

**Qué se pierde:** las prácticas, las cuentas y los ejercicios que creó el docente, las contraseñas reiniciadas y las observaciones.
**Qué vuelve solo:** las cuentas, los cursos, los temas y los ejercicios de la semilla (`docs/dominio.md` §9).

Para una demo está bien, porque todo es ficticio. **Para un colegio real no alcanza:** haría falta un plan de pago con disco
persistente, o una base de datos externa, y además copias de seguridad. Con disco persistente se puede seguir usando SQLite;
una base externa obliga a cambiar `backend/src/db/` y `backend/src/models/`.

### Consejos para la demo

1. Haz el último deploy con tiempo y **no juntes nada a `main` después**: cada cambio en `main` publica de nuevo y borra los datos.
2. Espera a que el deploy termine y corre el smoke test.
3. **Recién entonces** haz las prácticas de ejemplo, para que el panel del docente tenga algo que mostrar.
4. Hazlas poco antes de presentar y deja la app en uso. Si pasa unos 15 minutos sin visitas, se duerme y hay que repetirlas.
5. Justo antes de empezar, entra como docente y comprueba que los datos siguen ahí.

Plan B: con Docker Compose en una computadora los datos no se borran al reiniciar, porque viven en el volumen `refuerza-data`.

## Runbook de rollback

Usa este runbook cuando el smoke test falla o la nueva versión tiene un error grave.

### (a) Render

1. Entra al panel de Render → servicio **refuerza** → pestaña **Events** (o **Deploys**).
2. Busca el último deploy que funcionaba (marcado como `Deploy live` antes del actual).
3. Pulsa **Rollback** en ese deploy y confirma.
4. Cuando termine, repite el smoke test contra `https://refuerza.onrender.com/api/health`.
5. Arregla el error en una rama nueva y entra a `main` con un PR normal. El CI desplegará la corrección.

> Recuerda: en Render el disco es efímero. Al hacer rollback la base se recrea con la semilla ficticia.

### (b) Docker Compose

Ejemplo: `v1.1.0` falla y quieres volver a `v1.0.0`.

1. En tu `.env` cambia:
   ```
   REFUERZA_TAG=v1.1.0
   ```
   por:
   ```
   REFUERZA_TAG=v1.0.0
   ```
2. Descarga esa versión y reemplaza el contenedor:
   ```bash
   docker compose pull && docker compose up -d
   ```
3. Comprueba la versión y la salud:
   ```bash
   docker compose images
   curl -fsS http://localhost:3001/api/health
   ```

Los datos siguen en el volumen `refuerza-data`. Si la versión nueva cambió la estructura de la base,
revisa que la versión vieja la pueda leer antes de volver atrás.

## Si el paquete de GHCR es privado

Por defecto GitHub crea el paquete como **privado**. Entonces `docker compose pull` falla con
`unauthorized` o `denied`. Tienes dos opciones:

1. **Iniciar sesión** con un token personal (PAT classic) que tenga **solo** el permiso `read:packages`:
   ```bash
   docker login ghcr.io -u <tu-usuario-de-github>
   # Cuando pida la contraseña, pega el token (no se muestra en pantalla).
   ```
   El token **nunca** va en el repositorio, ni en `.env.example`, ni en `docker-compose.yml`.
2. **Hacerlo público** (solo si el equipo lo decide; la imagen no lleva secretos ni datos reales):
   GitHub → tu perfil → **Packages** → `refuerza` → **Package settings** → **Change visibility** → Public.

Render no usa GHCR: construye su propia imagen con el `Dockerfile` (ver `render.yaml`).
