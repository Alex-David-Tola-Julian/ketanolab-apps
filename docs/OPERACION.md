# Operación del laboratorio

## Inicio y restablecimiento

`npm run lab` levanta ambos sistemas vulnerables; `npm run secure` levanta sus versiones corregidas en otros puertos y con otras bases. `npm start` utiliza el modo corregido.

Para volver al seed: detener los servidores, ejecutar `npm run reset -- --mode=vulnerable --confirm=RESET` y reiniciar. Repetir con `--mode=secure` cuando corresponda. El restablecimiento elimina únicamente los dos archivos SQLite y las sesiones PHP dentro de la carpeta del modo seleccionado; no borra documentos o evidencia.

## Copia y restauración

1. Identificar el modo y generar un [baseline](../README.md).
2. Ejecutar `npm run backup -- --mode=vulnerable`. El programa produce dos copias consistentes con `VACUUM INTO` y un manifiesto en `backups/vulnerable/<marca-temporal>/`.
3. Registrar SHA-256, conteos de tablas, totales de pedidos y saldo/movimientos antes de la restauración.
4. Detener los dos servidores del modo de destino. Conservar una copia previa si hay trabajo que deba mantenerse.
5. Ejecutar `npm run restore -- --mode=vulnerable --from=backups/vulnerable/<marca-temporal> --confirm=RESTORE`.
6. Iniciar nuevamente y consultar `/api/health`. Ambos deben devolver integridad `ok`.
7. Comparar conteos, pedidos, existencias, vehículos, pasos y saldos con los valores de la copia. No basta con que la pantalla de inicio abra.
8. Documentar duración, resultado, discrepancias y conclusión en el papel DAT; mantener evidencias anterior y posterior.

Las copias y artefactos se excluyen de Git. La restauración acepta únicamente carpetas dentro de `backups/` y rechaza copias de otro modo. No importar datos de la empresa ni usar bases de producción.

Los comandos de copia/restauración nativos operan sobre `runtime/`; las bases de Compose están en volúmenes Docker diferentes. Para Docker se requiere ejecutar la copia en cada contenedor y conservar su salida fuera del volumen, o montar explícitamente un destino de prueba. No utilizar los comandos nativos asumiendo que modifican un volumen de Docker.

## Evidencias y bitácoras

- Cada sistema registra eventos de login, perfil y operaciones de negocio. El administrador puede consultar `/api/events`.
- Las evidencias originales quedan bajo `artifacts/`, asociadas al papel y a su versión.
- `npm run capture` registra una respuesta GET de un puerto local conocido, cabeceras seleccionadas, fecha real y huella. Omite cookies, tokens CSRF y hashes de contraseña.
- Para una prueba autenticada, `LAB_COOKIE` permite suministrar temporalmente la cookie al proceso de captura. No se guarda su valor en el artefacto. Debe obtenerse de la propia sesión local y revocarse al terminar.
- Las capturas no sustituyen la conclusión del auditor ni documentan por sí solas el criterio, el universo o la muestra.

## Problemas de instalación

| Síntoma | Comprobación |
|---|---|
| PHP no encontrado | Configurar `PHP_BIN`; comprobar `php --version` |
| could not find driver | Habilitar `pdo_sqlite` en el PHP de CLI utilizado |
| node:sqlite no disponible | Usar Node 24.x, no una instalación anterior |
| Puerto ocupado | Detener la instancia anterior; no iniciar dos veces el mismo modo |
| CSRF inválido | Consultar `/api/session` y enviar su token en `X-CSRF-Token`; el login rota el token |
| Bloqueo Solo acceso local | Utilizar `127.0.0.1` y no nombres de túneles ni IP pública |
| Sesión Node desaparece | Es intencional: sesiones en memoria; volver a ingresar |
| Docker no conecta | Iniciar Docker Desktop/Engine antes de Compose |

Los scripts no instalan, actualizan ni modifican la configuración global de PHP, Node, Docker o XAMPP.
