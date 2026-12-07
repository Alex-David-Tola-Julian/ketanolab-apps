# DAT — Revisión de cobertura, conclusiones y entrega a revisión cruzada

| Campo | Registro |
|---|---|
| Referencia | DAT-REV, cierre del dominio DAT (LC-DAT-01 a 05) |
| Versión | 1.0, borrador técnico para revisión |
| Responsable asignado | Jhamil Calixto Mamani Quea (validación pendiente) |
| Elaboración | Codex, asistencia técnica solicitada por el responsable; sin firma atribuida a Jhamil |
| Revisor independiente previsto | José Luis Gutiérrez Morales (revisión y fecha pendientes) |
| Fecha de la revisión | 7 de diciembre de 2026 |
| Commit de referencia | 93a673361d3a254faffdac4c8fd3999271635414, con modificaciones locales sin confirmar (README, package.json, scripts, tests, `scripts/audit-dat-01.mjs`, `scripts/php.mjs`, `scripts/verify-dat-evidence.mjs`, `papeles/`) |
| Alcance | LAB-A Chiqui Market y LAB-B VíaPass, modos vulnerable y corregido, datos sintéticos, instalación nativa local |

Este documento no emite hallazgos firmados ni aceptación del destinatario. Los defectos preparados son intencionales por diseño del ejercicio.

## 1. Verificaciones de esta revisión

| Verificación | Resultado | Cómo repetirla |
|---|---|---|
| Huellas de evidencia | 119 evidencias en 5 registros; 0 duplicados, 0 archivos faltantes, 0 huellas distintas | `npm run audit:dat-verify` |
| Huellas de capturas de pantalla completa | 11 imágenes de `capturas-reales/`, 0 fallos | `npm run audit:dat-verify` |
| Sintaxis y enlaces | Correctos | `npm run check` |
| Pruebas automatizadas del proyecto | 44 de 44 pasan | `npm test` |

La verificación de huellas prueba que los archivos de `artifacts/` no cambiaron desde que se registraron. No prueba que el procedimiento sea correcto: eso lo revisa la sección 5.

### Capturas de pantalla completa (Anexo F de cada informe)

Los recortes de JSON del lote original no mostraban dirección, hora ni la interfaz. El 7 de diciembre de 2026, de 14:59 a 15:06 (America/La_Paz), se repitió el procedimiento en un entorno aislado (copia del proyecto, bases nuevas, loopback) y se capturó la pantalla completa de Edge y de la consola, con barra de dirección o comando y hora del sistema visibles.

| Papel | Capturas | Qué muestran |
|---|---|---|
| LC-DAT-01 | 1 | Contraste estructural de VíaPass: sin índice único sobre `event_id` en vulnerable y con `unique_crossing_event` en corregido |
| LC-DAT-02 | 2 | CM-04 en la interfaz de Chiqui Market: pedido de Bs 0,01 en vulnerable y de Bs 65,00 en corregido |
| LC-DAT-03 | 2 | VP-04 en la interfaz de VíaPass: tres cargos de Bs 8,00 con la misma referencia en vulnerable y uno en corregido |
| LC-DAT-04 | 1 | Cuatro copias con SHA-256, integridad y conteos |
| LC-DAT-05 | 5 | Estado alterado, restauración con puertos cerrados (304 y 323 ms), 4 de 4 SHA-256 iguales a la copia, y estado recuperado |

Alcance: es una ejecución nueva, no sustituye la evidencia del lote original ni se atribuye a ella. Los resultados coinciden con los del lote original en cada caso reproducido. URL o comando, hora local, UTC y SHA-256 de cada imagen están en [REGISTRO_CAPTURAS_REALES.csv](REGISTRO_CAPTURAS_REALES.csv); las imágenes, los pasos y los registros de la ejecución están en `capturas-reales/`. No se retocaron píxeles. Los tiempos de 304 y 323 ms son una sola medición por modo. Una primera tanda de capturas de escritorio incluyó otras ventanas y se eliminó sin conservarla; las definitivas se tomaron con la ventana de auditoría al frente, verificado por programa antes de cada captura.

## 2. Cobertura frente al programa y a los criterios

| Papel | Criterio | Qué se ejecutó | Resultado | Cobertura |
|---|---|---|---|---|
| LC-DAT-01 | CTRL-DAT-01 y 02, estructural | 4 bases, 24 tablas, 128 columnas, 18 FK; 172 ensayos de restricción (171 rechazos esperados y 1 aceptación intencional) | Esquema igual a la fuente, `integrity_check` ok, 0 excepciones FK; `event_id` sin unicidad en vulnerable, con `unique_crossing_event` en corregido | Parcial: solo estructura |
| LC-DAT-02 | CTRL-DAT-02; CTRL-COD-02 para CM-04 | 20 casos (A01–A05 compra, B01–B05 recarga y paso, por modo); 12 rechazos sin efecto parcial; conciliación saldo contra ledger | Estados lógicos conservados en los rechazos; diferencia saldo/ledger = 0. CM-04: total de 1 centavo en vulnerable, 6 500 centavos en corregido | Muestra dirigida secuencial |
| LC-DAT-03 | CTRL-DAT-01; VP-04 | Alta, 2 reenvíos idénticos y 2 colisiones de `event_id` sobre VíaPass, más ensayo SQL revertido | Vulnerable: 4 cargos extra de 800 centavos (Bs 32,00 ficticios). Corregido: 0 cargos extra; 200 con registro previo y 409 en colisiones | Completa para VP-04 en HTTP secuencial |
| LC-DAT-04 | CTRL-DAT-03, copia | 4 copias con `VACUUM INTO`; 24 conteos y 16 totales de referencia | Integridad ok, esquema, filas y valores iguales al original; originales sin cambios | Copia local con servidores detenidos |
| LC-DAT-05 | CTRL-DAT-03, restauración | Cambio controlado, restauración nativa aislada, conciliación | Diferencia recuperado menos referencia = 0 en 4 bases; 12 consultas posteriores correctas | Dos ensayos locales con archivos pequeños |

### Criterios y escenarios sin cobertura DAT

- Concurrencia (dos solicitudes simultáneas contra el mismo saldo, existencia o `event_id`) no se probó en ningún papel.
- Una falla interna entre dos escrituras de una transacción no se forzó. La atomicidad se infiere de rechazos que ocurren antes del débito, no se observó con una interrupción.
- Tipos, fechas y precisión monetaria: las tablas no son STRICT y no se verificaron exhaustivamente.
- Frecuencia de respaldo, retención, cifrado, almacenamiento externo y copia con la aplicación en marcha están fuera del ensayo.
- No hay objetivo RTO/RPO acordado, así que los tiempos observados (382,099 ms vulnerable y 349,237 ms corregido para el comando; 747,944 y 707,132 ms hasta salud de los dos servicios) no se comparan con ninguna meta.
- Docker no se ejecutó.
- Los escenarios CM-04 y VP-04 son los únicos del programa DAT. Los demás pertenecen a otros dominios.

## 3. Conclusiones por criterio

| Criterio | Conclusión propuesta | Fundamento |
|---|---|---|
| CTRL-DAT-01: un evento, un cargo | **No satisfactorio en vulnerable; satisfactorio en corregido** para los casos probados | LC-DAT-03: sin índice único ni consulta previa, cada reenvío o colisión creó un paso, un movimiento y un cargo |
| CTRL-DAT-02: saldos, existencias y conciliación | **Satisfactorio en la muestra**, en ambos modos | LC-DAT-02: 12 rechazos sin efecto, saldo igual a ledger. El cuadre aritmético no detecta duplicados por clave (LC-DAT-03, E-5) |
| CTRL-DAT-03: copia y restauración | **Satisfactorio en el ensayo local aislado** | LC-DAT-04 y 05: integridad, conteos, valores y SHA-256 físico iguales a la copia |
| CTRL-COD-02 (CM-04), referencia cruzada | **No satisfactorio en vulnerable; satisfactorio en corregido** | LC-DAT-02, A02. La causa se documenta una sola vez en LC-COD-03 |

"Satisfactorio" acredita únicamente lo ejecutado y medido (regla de evidencia del documento maestro).

## 4. Salidas de la etapa

| Salida | Documento | Estado |
|---|---|---|
| Hallazgo consolidado VP-04 | [DAT_HALLAZGO_01.md](DAT_HALLAZGO_01.md) | Borrador no firmado |
| Nueva prueba de VP-04 | [DAT_NUEVA_PRUEBA_01.md](DAT_NUEVA_PRUEBA_01.md) | Borrador, con evidencia de LC-DAT-03 |
| Observaciones sin hallazgo | Sección 6 | Para decisión del revisor |
| Aportes al manual | Sección 7 | Propuesta |
| Control de huellas | `npm run audit:dat-verify` | Disponible |

## 5. Puntos que el revisor debe mirar de forma crítica

Los siguientes puntos se encontraron al revisar los papeles. Ninguno invalida los resultados, pero conviene decidir cómo cerrarlos.

1. **Versiones del papel (resuelto).** Cada papel lleva ahora una sola versión en su informe y en su `.md`: LC-DAT-01 versión 1.3 (1.2 más el Anexo F) y LC-DAT-02 a 05 versión 1.1 (1.0 más el Anexo F).
2. **Procedimientos en Git (resuelto).** `scripts/audit-dat-01.mjs` a `audit-dat-05.mjs` (con `audit-dat-snapshot.mjs`) se ejecutan con `npm run audit:dat01` a `audit:dat05`. Se repitieron los cuatro nuevos con los mismos resultados (LC-DAT-02: 20 casos y 1 desviación, CM-04; LC-DAT-03: 12 casos HTTP y 2 pruebas SQL; LC-DAT-04: 24 conteos, 16 totales y 20 registros; LC-DAT-05: 25 registros). Cambios frente a las copias ejecutadas: raíz del proyecto calculada desde el script, guarda `--execute`, ruta propia y, en LC-DAT-05, la última corrida de LC-DAT-04 en lugar de una fija. La copia ejecutada original sigue registrada con su huella como evidencia; el script del repositorio no es byte a byte idéntico a ella.
3. **Cambios confirmados (resuelto).** El trabajo está confirmado en la rama `auditoria-dat-papeles`. Quedan sin confirmar solo los cambios de esta tanda hasta su commit; el lote de evidencia original se ejecutó sobre `93a6733` con cambios locales, como declaran los papeles.
4. **Ortografía (resuelto).** Se acentuaron los textos descriptivos de los registros de LC-DAT-04 y 05 y de los scripts que los generan. No se tocaron nombres de archivo ni encabezados de columna, que forman parte de la evidencia con huella.
5. **Registro general incompleto.** `REGISTRO_EVIDENCIA_DAT.csv` solo cubre LC-DAT-01. Los otros cuatro papeles tienen su propio registro; la verificación los recorre todos.
6. **LC-DAT-05 y los logins.** Los inicios de sesión posteriores a la restauración agregan eventos de bitácora; el papel lo declara y preservó los archivos recuperados antes. El revisor puede comprobar esa secuencia en EV-DAT-05-010 a 020.
7. **Ensayo preparatorio fallido de LC-DAT-05.** El primer intento se detuvo por falta de `shared/` y no se atribuye como recuperación. Debe seguir visible y no eliminarse al ordenar `artifacts/`.

## 6. Observaciones que no se elevan a hallazgo

| Ref. | Observación | Por qué no es hallazgo todavía |
|---|---|---|
| DAT-O1 | Las tablas SQLite no son STRICT; `actor_id` de las bitácoras, `category` de vehículos y `reference` de movimientos no tienen FK. | Se verificaron los datos existentes sin violaciones. No se demostró un efecto. Se puede probar con inserciones inválidas en una copia. |
| DAT-O2 | CM-04 (precio del cliente) aparece en LC-DAT-02. | Se consolida con el dominio COD (LC-COD-03). No se duplica la causa. |
| DAT-O3 | No se probó concurrencia en saldo, existencias ni `event_id`. | Es una limitación de alcance. Si el revisor la considera relevante, requiere un nuevo papel. |

## 7. Aportes al manual de desarrollo seguro

Cada punto se sostiene con evidencia del expediente y no con una afirmación general.

1. **Unicidad en la base y en la aplicación.** Un evento de negocio con identificador externo (`event_id`) debe tener índice único en la base y devolver el registro previo si coincide, o 409 si el vehículo o la estación difieren. Evidencia: LC-DAT-03.
2. **Cuadrar saldos no basta.** La conciliación saldo/ledger concilió también en el modo vulnerable con cargos duplicados, así que debe acompañarse de una verificación de unicidad. Evidencia: LC-DAT-03, E-5.
3. **Calcular importes en el servidor.** Un precio recibido del cliente no se usa para el total. Evidencia: LC-DAT-02, CM-04.
4. **Validar antes de escribir.** Cantidad cero, fraccionaria o superior a la existencia, recarga negativa o excesiva, y saldo inferior a la tarifa se rechazan sin dejar efectos parciales. Evidencia: LC-DAT-02, doce rechazos.
5. **Respaldo con `VACUUM INTO` y verificación.** Verificar integridad, esquema, conteos y valores; no comparar el SHA-256 del archivo, que cambia al reorganizarse el almacenamiento. Evidencia: LC-DAT-04.
6. **Restaurar con servicios detenidos y conciliar antes de autenticar.** Evidencia: LC-DAT-05.
7. **Documentar RTO/RPO.** Sin objetivo acordado, los tiempos medidos no permiten concluir cumplimiento.
8. **Considerar STRICT y FK completas** en SQLite para tipos y referencias (DAT-O1), sujeto a la decisión del revisor.

## 8. Hoja de revisión cruzada (José Luis Gutiérrez Morales)

Paquete para revisar: los cinco informes (`.docx`/`.pdf`), los CSV de cada papel, este documento, la ficha y la nueva prueba. El autor no se autoaprueba (programa del equipo).

| Control del revisor | Cómo comprobarlo | Resultado | Fecha |
|---|---|---|---|
| Huellas de evidencia intactas | `npm run audit:dat-verify` | Pendiente | |
| Pruebas del proyecto | `npm run check` y `npm test` | Pendiente | |
| Cada caso del informe tiene su evidencia | Cruzar los códigos `EV-DAT-0N-xxx` del informe con el registro CSV | Pendiente | |
| Cifras de los resúmenes coinciden con los CSV | Comparar `*_ANTES_DESPUES.csv`, `*_CONTEOS_*.csv` y `*_MATRIZ_PRUEBAS.csv` con el informe | Pendiente | |
| Conclusiones no superan la evidencia | Leer las secciones "Evaluación y conclusión" y la sección 3 | Pendiente | |
| Puntos de la sección 5 resueltos o aceptados | Decidir cada uno | Pendiente | |
| Aceptación de la ficha VP-04 | Revisar [DAT_HALLAZGO_01.md](DAT_HALLAZGO_01.md) | Pendiente | |

Firmas: Jhamil Calixto Mamani Quea, responsable, pendiente. José Luis Gutiérrez Morales, revisor independiente, pendiente.
