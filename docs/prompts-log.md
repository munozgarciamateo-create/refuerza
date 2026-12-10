# Bitácora de Prompts — LabReserva

Registro de iteraciones **reales** con Claude Code donde la IA se equivocó, ignoró una capa
o asumió algo incorrecto. Mínimo 5. Cada entrada termina con la regla que se agregó al
contexto para que no vuelva a pasar.

> Herramienta: Claude Code (equivalente a OpenCode en la guía; ver `GUIA-CLAUDE-CODE.md`).
> `AGENTS.md` = reglas del proyecto; `CLAUDE.md` lo importa con `@AGENTS.md`.

## Plantilla

### Iteración N — <módulo / archivo>
- **Fecha / autor:**
- **Modo:** Plan / Normal / Auto-accept
- **Prompt enviado:**
  ```
  (pegar el prompt exacto)
  ```
- **Qué falló en la respuesta:** (capa ignorada, SQL en controller, número mágico, asumió una regla que no está en dominio.md, test que no fallaba en Red, etc.)
- **Evidencia:** (archivo:línea, salida de `npm test`, fragmento de `git diff`)
- **Prompt corregido:**
  ```
  ```
- **Regla agregada al contexto:** (archivo — texto exacto agregado a `AGENTS.md`, `docs/api.md` o `docs/dominio.md`)
- **Resultado tras la corrección:**

---

### Iteración 1 — Esqueleto M0 (`backend/package.json`, `frontend/package.json`)
- **Fecha / autor:** 2026-12-10 / equipo
- **Modo:** Plan → Normal
- **Prompt enviado:**
  ```
  [TAREA ATÓMICA] Propón el esqueleto ... La carpeta ../medapp es la app de referencia:
  imita su estructura de carpetas y sus versiones de dependencias.
  ```
- **Qué falló en la respuesta:** la IA copió de MedApp las versiones de las herramientas de desarrollo (`vitest ^2.1.1`, `vite ^5.4.7`) sin auditarlas. El commit M0 (`aa07b35`) salió con 2 vulnerabilidades críticas (`vitest`, `tinypool`) y 1 alta (`vite`) en cada paquete.
- **Evidencia:** `npm audit` → "11 vulnerabilities (8 moderate, 1 high, 2 critical)" en `frontend/`; el mismo resultado de crítica y alta en `backend/`.
- **Prompt corregido:**
  ```
  Actualiza vitest y vite a las versiones que eliminan las vulnerabilidades críticas y altas
  de npm audit, en backend y frontend. Verifica que npm test, npm run build y
  npm audit --audit-level=high pasen.
  ```
- **Regla agregada al contexto:** `AGENTS.md` § Dependencias: "Las dependencias deben pasar `npm audit --audit-level=high`; no copiar versiones de MedApp con vulnerabilidades conocidas." También se añadió la auditoría a § Comandos de Verificación y la versión mínima de Node a § Stack y Arquitectura.
- **Resultado tras la corrección:** vitest 5.1.2, vite 8.4.2, @vitejs/plugin-vue 6.1.1 y jsdom 31.1.0; `npm audit --audit-level=high` termina con código 0 en los dos paquetes.

### Iteración 2 —
### Iteración 3 —
### Iteración 4 —
### Iteración 5 —

## Errores típicos a vigilar (para revisar cada respuesta)
- SQL dentro de `controllers/` o validación de negocio en `routes/`.
- `req`/`res` importados en `services/`.
- Números sueltos (`180`, `30`, `2`) en vez de constantes.
- Solape mal calculado: tratar `10:00–11:00` y `11:00–12:00` como conflicto.
- Comparar fechas en UTC en lugar de `America/La_Paz`.
- Respuestas en snake_case o con formato de error distinto al de `docs/api.md`.
- Endpoints o campos inventados que no están en el contrato.
- Aceptar `role` en el registro (escalamiento a `lab_manager`).
