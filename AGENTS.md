# Trabajo en Ketanolab Apps

Leer README.md, docs/ARQUITECTURA.md y docs/auditoria/00_DOCUMENTO_MAESTRO.md antes de editar.

- Dos sistemas independientes: PHP/PDO_SQLite y Node 24/node:sqlite; no atribuir frameworks o bases no implementados.
- El laboratorio vulnerable permanece local y requiere activación explícita. No conectar información real ni publicar sus APIs.
- La configuración Vercel publica únicamente el build estático de demostración. Mantenerlo separado del backend y probar sus exclusiones.
- Cada defecto de entrenamiento tiene un código CM o VP, rama vulnerable, comportamiento corregido y prueba reproducible. No eliminarlo accidentalmente ni añadir capacidades de acceso al host.
- Las variables de laboratorio y datos no se eligen desde query parameters ni formularios. La sesión no puede cambiar el modo.
- Mantener datos de vulnerable/corregido separados y preservar legacy/. No ejecutar ni atribuir evidencias antiguas como resultados del alcance nuevo.
- Las fuentes compartidas de UI son shared/styles.css, shared/client.js y shared/demo.js; scripts/sync-assets.mjs sincroniza las copias de public/.
- Probar con npm run check y npm test. Revisar escritorio y móvil al cambiar la interfaz. No afirmar ejecución Docker o despliegue sin evidencia.
- No convertir escenarios preparados o tests del desarrollador en hallazgos firmados. Los papeles identifican autor, versión, criterio, evidencia y conclusión.
- Conservar runtime/, backups/ y artifacts/ fuera de Git. No imprimir tokens, cookies ni credenciales reales.
