---
description: Aplica el ciclo TDD (Red-Green-Refactor) a un requisito del dominio
argument-hint: <requisito o RN-xx a implementar>
---
Aplica estrictamente el ciclo TDD (Red-Green-Refactor) para el requisito: $ARGUMENTS

1. Lee @docs/dominio.md y @docs/api.md. Identifica la(s) regla(s) RN-xx y los códigos de error que aplican. Si el requisito es ambiguo, pregunta antes de seguir.
2. Escribe PRIMERO los tests en Vitest/Supertest cubriendo flujo normal y casos borde (límites exactos, valores justo dentro/fuera, rol incorrecto, recurso ajeno). Unitarios para `services/` y de integración para la ruta.
3. Ejecuta los tests (`cd backend && npm test`) y verifica que FALLEN (fase Red). Muéstrame la salida y detente para que el equipo la revise.
4. Implementa el código mínimo limpio para que pasen (fase Green), respetando las capas de AGENTS.md y usando constantes con nombre.
5. Ejecuta toda la suite y confirma que todo está en verde.
6. Propón refactorizaciones manteniendo todos los tests en verde. Si el contrato cambió, actualiza `docs/api.md`.
7. Termina con: archivos tocados, tests agregados y una línea sugerida para la bitácora de defectos de `docs/qa-plan.md`.
