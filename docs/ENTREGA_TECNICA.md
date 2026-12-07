# Entrega técnica del laboratorio

| Componente | Implementación |
|---|---|
| LAB-A | Chiqui Market, PHP nativo y PDO_SQLite |
| LAB-B | VíaPass, Node.js 24 y node:sqlite |
| Interfaz | HTML semántico, CSS adaptable, módulos JavaScript e ilustraciones SVG locales |
| Datos | Seed sintético, separado por aplicación y modo |
| Correcciones | Mismo código con controles explícitos y pruebas comparativas |
| Demostración | Build estático aislado preparado para Vercel |
| Aplicación anterior | Conservada en legacy/catalogo-liberaciones |
| Referencia exacta de código | Commit y árbol de trabajo capturados por `npm run baseline` |

## Instalación comprobada

La validación nativa se realizó en Windows con Node **v24.22.1**, PHP CLI **8.2.12**, SQLite PHP **3.39.2** y SQLite Node **3.53.4**. Son versiones observadas en la máquina de trabajo, no una recomendación de conservar esos parches. Antes de una nueva auditoría se registra la instalación del equipo y se revisan sus avisos oficiales.

Los Dockerfiles proponen las líneas PHP 8.4 y Node 24. Su versión efectiva y digest se obtienen al construir. Docker Engine no estaba iniciado en el entorno de validación; se comprueba la sintaxis de Compose, pero no se afirma haber construido ni ejecutado las imágenes.

## Verificación funcional

La corrida `npm test` ejecutó **44 comprobaciones satisfactorias**. Incluye autenticación, autorización de recursos, compra/inventario, reseñas, precios/tarifas, CSRF, privilegios, cargos duplicados, CSV, depuración, cabeceras, rutas privadas y separación del build público. Se contrastaron los modos vulnerable y corregido en ambas aplicaciones.

La primera corrida restringida no podía conectar sockets locales. La corrida válida se realizó con permiso de acceso a localhost y alcanzó los endpoints reales de PHP y Node; no fue una simulación de respuestas.

## Verificación visual

Se verificaron en Chromium las aplicaciones locales y sus dos demostraciones, además de la portada pública, con viewports **1440 × 1000** y **390 × 844**. Se revisaron capturas completas, login, carrito, compra, pedidos, recarga, vehículos y detalle. Se comprobó ausencia de errores de página y desbordamiento horizontal. Se corrigió la navegación de Chiqui Market para conservar acceso a pedidos y perfil en móvil.

Las ilustraciones forman parte del repositorio y no necesitan servicios externos. Los formularios, reseñas y datos generados por usuarios se representan con nodos de texto; la interpretación HTML de reseñas se reserva explícitamente al escenario CM-03 del laboratorio vulnerable.

## Copias y evidencia

La administración genera copias consistentes con `VACUUM INTO`. El procedimiento de restauración compara instalación, integridad y datos. [Operación](OPERACION.md) explica los comandos y los límites entre bases nativas y volúmenes Docker.

[Baseline](../scripts/baseline.mjs) registra commit, árbol modificado, runtimes y hashes. [Captura HTTP](../scripts/capture.mjs) registra únicamente solicitudes GET locales y omite cookies, tokens y hashes de contraseña. Los artefactos se conservan localmente y se excluyen del repositorio público.

## Límites de la entrega

- No se ha publicado ni activado un despliegue Vercel desde este trabajo.
- El modo corregido cubre los escenarios especificados, no todas las debilidades posibles de una aplicación comercial.
- No se han instalado Laravel, Next, PostgreSQL o Supabase ni se presentan controles de esos productos como evaluados.
- No hay datos, pagos, servidores o credenciales de producción.
- La ejecución y evidencia del desarrollador validan el laboratorio; el equipo debe elaborar y revisar sus propios papeles antes de emitir hallazgos.

[Documento maestro](auditoria/00_DOCUMENTO_MAESTRO.md) · [Arquitectura](ARQUITECTURA.md) · [Catálogo de escenarios](auditoria/02_ESCENARIOS.md)
