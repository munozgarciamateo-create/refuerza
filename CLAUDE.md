@AGENTS.md

## Claude Code (flujo de trabajo del taller)
- Trabaja en **Plan Mode** (Shift+Tab o `/plan`) para analizar y proponer; no edites archivos hasta que el equipo apruebe el plan.
- Una tarea atómica por prompt: un módulo/capa a la vez. Nunca "crea todo el backend".
- Al terminar un cambio: corre los comandos de verificación de AGENTS.md y muestra el resumen de `git diff --stat`.
- No hagas `git commit` ni `git push` salvo que el equipo lo pida explícitamente.
- No leas ni modifiques archivos `.env`; usa `.env.example`.
