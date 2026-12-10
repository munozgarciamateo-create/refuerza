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

### Iteración 1 —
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
