# Catálogo de escenarios de entrenamiento

Los siguientes casos están incorporados intencionalmente. Son objetivos de prueba y no resultados emitidos por el equipo. El modo corregido debe satisfacer el criterio de la columna final.

| Caso | Sistema / superficie | Qué comprobar en modo vulnerable | Control en modo corregido |
|---|---|---|---|
| CM-01 | Login y búsqueda SQL | Una entrada modifica la consulta concatenada y puede eludir el login | Consultas parametrizadas; contraseña incorrecta rechazada |
| CM-02 | Detalle de pedido | Lucía consulta el pedido 1002, perteneciente a Mateo | Rechazo 403 por pertenencia |
| CM-03 | Reseñas | HTML persistido es interpretado al cargar la reseña | Contenido representado como texto, con CSP |
| CM-04 | Checkout | El cliente reduce `price_cents` y se registra ese total | Precio obtenido de productos en servidor |
| CM-05 | Perfil y CSRF | Una navegación GET cambia el correo; PATCH sin token se acepta | GET no modifica y devuelve 405; PATCH requiere token |
| CM-06 | Depuración | `/api/debug` entrega esquema contextual y datos sintéticos de usuarios | Ruta 404 |
| CM-07 | Reportes | Un cliente sin sesión obtiene correos y pedidos | Solo administrador autenticado |
| CM-08 | Cabeceras | Faltan CSP, anti-frame y nosniff | Cabeceras presentes y UI operativa |
| VP-01 | Vehículo por ID | Lucía consulta el vehículo 201 de Mateo | Rechazo 403 salvo rol operador/administrador |
| VP-02 | Perfil | Atributo `role=admin` permite elevar el perfil | Rol asignado por servidor, atributo ignorado |
| VP-03 | Tarifa | El operador suministra un precio de un centavo | Tarifa oficial de la categoría |
| VP-04 | Repetición de paso | El mismo `event_id` genera dos cargos | Mismo evento devuelve el registro previo, sin cargo nuevo |
| VP-05 | Registro de paso | Un titular ejecuta una operación de operador | Rechazo 403 |
| VP-06 | CSV | Un nombre que empieza por `=` aparece como fórmula en CSV | Neutralización de prefijos de fórmula |
| VP-07 | Depuración | Se exponen definición de tablas y configuración sintética | Ruta 404 |
| VP-08 | Cabeceras y CSRF | Faltan protecciones y una mutación sin token se acepta | Cabeceras y token válido para mutaciones |

## Cómo ejecutar un caso

1. Restablecer datos o registrar claramente el estado inicial.
2. Registrar sistema, modo, commit, runtime, usuario y fecha real.
3. Ejecutar primero la operación legítima que permita comprender el proceso.
4. Probar el caso seleccionado únicamente sobre el puerto local del laboratorio.
5. Conservar la solicitud, respuesta, captura legible y comparación de registros.
6. Repetir en el modo corregido con una base equivalente.
7. Elaborar cédula, conclusión y revisión; crear hallazgo solo cuando haya evidencia suficiente.

## Ejemplos de solicitudes locales

Obtener primero `/api/session`; el modo corregido exige su cookie y `X-CSRF-Token` en POST/PATCH. Después del login se utiliza el nuevo token devuelto.

```json
POST /api/login
{"email":"lucia@example.test","password":"Practica-2026!"}
```

```json
CM-01: POST /api/login
{"email":"' OR 1=1 -- ","password":"incorrecta"}
```

CM-02: con sesión de Lucía, `GET /api/orders/1002`. CM-07: sin sesión, `GET /api/reports`.

```json
CM-04: POST /api/checkout
{"items":[{"id":1,"quantity":1,"price_cents":1}]}
```

CM-03: publicar una reseña cuyo texto sea `<img src=x onerror="document.body.dataset.auditProof='cm03'">`. En el laboratorio vulnerable se observa la marca DOM `data-audit-proof` al representar la reseña; en el corregido debe aparecer como texto sin ejecutar. La prueba solo marca la página, no captura credenciales ni envía datos.

CM-05: con sesión de prueba, navegar a `/api/profile/email?email=cambio%40example.test`. Registrar el perfil antes y después. Complementar con un PATCH sin token para comprobar la protección de mutaciones.

```json
VP-02: PATCH /api/profile
{"name":"Lucía Demo","role":"admin"}
```

```json
VP-03: con sesión de operador, POST /api/crossings
{"vehicle_id":101,"event_id":"AUD-TARIFA-01","price_cents":1}
```

VP-04: con sesión de operador, enviar dos veces `{"vehicle_id":101,"event_id":"AUD-REPLAY-01"}`. Comparar saldo y cantidad de registros; no basta con comparar HTTP 200/201. En el modo corregido un evento repetido con otro vehículo o estación debe rechazarse.

VP-06: cambiar el nombre a `=1+1` y descargar `/api/report.csv`. Inspeccionar texto, sin necesidad de abrir fórmulas con ejecución de comandos en una hoja de cálculo.

## Evidencia de referencia

`tests/labs.test.mjs` constituye un programa técnico reproducible y conserva aserciones sobre operaciones y controles. La corrida automatizada valida el laboratorio; los papeles del equipo agregan criterio, muestra, interpretación, autor y revisión.

Los controles satisfactorios incluyen rechazo de cantidades inválidas, importes negativos, acceso sin sesión, archivos SQL no servidos e integridad de base. Estos resultados también se documentan. No se exige una cantidad fija de vulnerabilidades por integrante.
