# Documento maestro de auditoría de las aplicaciones

| Información | Definición |
|---|---|
| Destinatario académico | Ketanolab S.R.L. |
| Aplicación principal | LAB-A, Chiqui Market |
| Aplicación complementaria | LAB-B, VíaPass |
| Objeto técnico | Código y configuración de este repositorio, versiones instaladas y bases sintéticas locales |
| Naturaleza | Evaluación académica de controles y seguridad de aplicaciones |
| Ambientes comparados | Baseline vulnerable y baseline con correcciones de los escenarios |
| Equipo | Seis auditores con dominios ACC, COD, SUM, DAT, INF y GOB |
| Evidencia | Pruebas propias identificadas por papel, sistema, modo, commit y fecha real |
| Demostración Vercel | Vista estática separada; fuera de las pruebas del backend |
| Entregables | Papeles revisados, hallazgos validados, informe, manual de desarrollo seguro y plan de acción |

## Objetivo

Evaluar si los controles de acceso, procesamiento, integridad, configuración, cambio y recuperación protegen los procesos seleccionados. Documentar deficiencias efectivamente comprobadas y repetir los casos después de aplicar el control correspondiente.

## Alcance

Chiqui Market: login, catálogo, carrito/checkout ficticio, pedidos, reseñas, perfiles, reportes, bitácora y almacenamiento. VíaPass: login, perfiles, vehículos, recargas ficticias, tarifas, pasos, movimientos, exportación, bitácora y almacenamiento.

Se inspeccionan PHP, JavaScript/Node, SQL, configuración de arranque y demostración, scripts, documentación y pruebas. La infraestructura nativa es la máquina local y sus procesos. Si se usa Docker, se registra otra instalación con sus imágenes/digests y configuración real.

No se atribuyen resultados al software de producción de Ketanolab, sus clientes, NIT, redes ni bases reales. No existen PostgreSQL, Supabase, Laravel o Next en este baseline. No se evalúan proveedores cloud desde un laboratorio SQLite. La reconstrucción empresarial y el expediente legal pertenecen al repositorio documental, no se simulan como certificados aquí.

## Secuencia de trabajo

| Fase | Actividad | Documentos |
|---|---|---|
| 1. Preparación | Acordar alcance, autorización, objetos, roles y reglas de pruebas | Encargo, inventario, arquitectura, responsabilidades |
| 2. Planificación | Registrar baseline; valorar riesgos; seleccionar controles, casos y muestras | MPA, matriz de riesgos, cuestionarios y programas |
| 3. Ejecución | Recorrer operaciones; realizar pruebas; conservar solicitudes, respuestas y datos | Cédulas sumarias/analíticas, evidencia y registro de revisión |
| 4. Evaluación | Corroborar desviaciones, causa y riesgo; consolidar duplicados | Ficha de hallazgo y matriz consolidada |
| 5. Nueva prueba | Ejecutar el mismo caso en modo corregido, con datos comparables | Corrección, evidencia posterior y conclusión |
| 6. Comunicación | Revisar cobertura y resultados; explicar riesgos y acciones | Informe, comentarios, manual, plan de acción y acta de entrega |

## Relación con los legajos

**LP:** descripción de sistemas, arquitectura, datos, responsables y criterios. **PL:** alcance, baseline, riesgos, programas, muestras y cronograma. **LC:** ejecución, evidencias, cédulas, hallazgos y nuevas pruebas. **LR:** memorándum resumen, informe, manual, respuesta de la entidad y plan de acción.

El cartapacio Word/PDF del repositorio documental conserva sus referencias. Estos archivos aportan el contrato técnico del laboratorio y las fuentes para los nuevos papeles; no reemplazan ni sobrescriben los legajos anteriores.

## Reglas de evidencia

Identificar fecha real, commit, modo, usuario de prueba, activo y caso. Conservar controles satisfactorios y desviaciones. Un test automatizado acredita lo que ejecutó y midió; no equivale a un dictamen ni a una aceptación del destinatario.

Los dieciséis escenarios son conocimiento de preparación del laboratorio. La causa es intencional por diseño del ejercicio. El equipo no debe presentarlos como vulnerabilidades descubiertas en producción ni convertir automáticamente cada escenario en un hallazgo separado. Los problemas relacionados pueden consolidarse.

## Lecturas relacionadas

[Criterios y arquitectura](01_CRITERIOS_Y_ALCANCE.md) · [Escenarios](02_ESCENARIOS.md) · [Equipo y programas](03_EQUIPO_Y_PROGRAMAS.md) · [Plantillas](plantillas/README.md) · [Entrega técnica](../ENTREGA_TECNICA.md)
