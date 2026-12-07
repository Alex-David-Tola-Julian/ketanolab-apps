# LC-DAT-01 — Esquemas, restricciones y datos sintéticos

| Campo | Registro |
|---|---|
| Referencia | LC-DAT-01, legajo corriente, dominio DAT |
| Versión del papel | 1.3, borrador técnico para revisión |
| Estado | Ejecución técnica terminada; validación del responsable y revisión independiente pendientes |
| Responsable asignado | Jhamil Calixto Mamani Quea |
| Elaboración y ejecución técnica | Codex, asistencia técnica solicitada por el responsable; sin firma atribuida a Jhamil |
| Fecha real de la ejecución utilizada | 7 de diciembre de 2026, 12:34:33–12:34:35, America/La_Paz (UTC−04:00) |
| Fecha UTC | 2026-12-07T16:34:33.723Z a 2026-12-07T16:34:35.767Z |
| Revisor previsto | José Luis Gutiérrez Morales; revisión y fecha pendientes |
| Sistemas y ambientes | LAB-A / Chiqui Market y LAB-B / VíaPass; modos vulnerable y secure, instalación nativa local |
| Caso de prueba | Inspección estructural DAT-01; contraste de unicidad relacionado con VP-04, sin probar todavía su cargo funcional |
| Commit de referencia | 93a673361d3a254faffdac4c8fd3999271635414 |
| Árbol de trabajo | Con modificaciones locales; el commit no identifica por sí solo esos cambios. EV-DAT-01-002 y 003 conservan hashes de fuentes y procedimiento |
| Runtimes observados | Node v24.22.3; PHP 8.4.28; SQLite PHP y Node 3.54.1 |
| Usuario / rol de prueba | Operador técnico local con acceso a los archivos sintéticos; inspección SQLite directa. Consulta HTTP de salud sin autenticación |
| Población y selección | Censo de cuatro bases: 24 instancias de tabla, 128 columnas y 18 relaciones FK declaradas. Datos iniciales: 78 filas entre las cuatro bases. Ensayos dirigidos por restricción, no muestreo estadístico |
| Evidencia utilizada | Lote 2026-12-07T16-34-33-723Z; once archivos identificados en REGISTRO_EVIDENCIA_DAT.csv |

## Objetivo, criterio y riesgo

Determinar si los esquemas efectivos corresponden a las definiciones del proyecto, si las restricciones declaradas rechazan las operaciones inválidas seleccionadas y si los datos sintéticos iniciales preservan integridad física y referencial.

Los criterios específicos de este papel son:

| Referencia del papel | Resultado esperado | Correspondencia |
|---|---|---|
| DAT01-C1 | Tablas y definiciones SQL efectivas coinciden con el esquema fuente de cada aplicación | Programa LC-DAT-01 y arquitectura implementada |
| DAT01-C2 | PK, NOT NULL, UNIQUE, FK y CHECK declarados se aplican a los casos seleccionados | Programa LC-DAT-01; apoyo parcial a CTRL-DAT-02 |
| DAT01-C3 | Conexiones nativas con foreign_keys=1; integrity_check=ok; foreign_key_check sin excepciones y sin huérfanos en las relaciones declaradas | Integridad estructural del programa DAT |
| DAT01-C4 | Procedencia del seed identificada; correos del dominio sintético, roles previstos y hashes no vacíos; sin excepciones en las consultas seleccionadas | Datos sintéticos del alcance autorizado |
| DAT01-C5 | VíaPass corregido incorpora unicidad de event_id; vulnerable conserva la ausencia intencional del control | CTRL-DAT-01, cobertura estructural parcial; impacto y repetición HTTP reservados a LC-DAT-03 |

Se consideran los riesgos de registros huérfanos, duplicación de identificadores, campos obligatorios nulos y valores contrarios a las restricciones declaradas. Esta cédula no asigna severidad ni emite un hallazgo de producción.

Referencias: [programa del equipo](../03_EQUIPO_Y_PROGRAMAS.md), [criterios operacionales](../01_CRITERIOS_Y_ALCANCE.md), [escenario VP-04](../02_ESCENARIOS.md) y [arquitectura](../../ARQUITECTURA.md). Se utilizan reglas funcionales locales; no se atribuyen requisitos normativos específicos no verificados.

## Procedimiento ejecutado

1. Leer alcance, arquitectura, programa y plantillas. Identificar las cuatro bases separadas por aplicación y modo. Conservar el baseline, los hashes de las fuentes y una copia del procedimiento utilizado.
2. Inicializar las bases mediante los servidores reales del proyecto en loopback. Las primeras bases se crearon desde el seed; las ejecuciones posteriores conservaron sus datos. Consultar la salud de cada instancia y detener el proceso antes de inspeccionar su archivo.
3. Abrir las conexiones nativas de PHP y Node con las mismas funciones de inicialización de las aplicaciones; registrar sus versiones y foreign_keys=1. El índice único de VíaPass seguro se creó mediante su arranque real.
4. Inventariar sqlite_schema, table_info, foreign_key_list e index_list/index_info. Comparar las definiciones de tablas con una instancia en memoria creada desde el esquema fuente. Generar el diccionario de columnas y el mapa de relaciones.
5. Consultar integrity_check y foreign_key_check. Contar registros huérfanos mediante uniones por cada FK declarada. Comprobar las condiciones seleccionadas de los datos sintéticos sin exportar contraseñas, hashes de contraseña ni sesiones.
6. Ejecutar 43 ensayos por base: claves primarias, cada columna NOT NULL declarada no PK, unicidad, cada FK y las reglas CHECK. En las bitácoras inicialmente vacías, crear una fila temporal únicamente dentro de la transacción de prueba.
7. En VíaPass, intentar duplicar un event_id mediante SQL directo. Esperar aceptación en vulnerable y rechazo en secure. Este ensayo no genera un cargo HTTP ni mide diferencias de saldo.
8. Aislar cada ensayo con SAVEPOINT, revertirlo y finalizar toda la sesión con ROLLBACK. Comparar conteos y SHA-256 del archivo antes y después. Conservar cada consulta, error y resultado en la matriz y en los archivos JSON originales.

La ejecución reproducible está disponible mediante `npm run audit:dat01`. Cada repetición crea un lote de evidencia nuevo y no sustituye el lote utilizado en este papel.

## Inventario y datos iniciales observados

Los conteos siguientes fueron iguales en los dos modos de cada aplicación:

| Sistema | Tabla | Columnas | Filas por modo | Relaciones declaradas |
|---|---|---:|---:|---|
| LAB-A | users | 5 | 4 | Correo único; roles buyer, seller, admin |
| LAB-A | products | 7 | 12 | Precio positivo y existencias no negativas |
| LAB-A | orders | 5 | 2 | user_id → users.id |
| LAB-A | order_items | 5 | 3 | order_id → orders.id; product_id → products.id |
| LAB-A | reviews | 5 | 1 | user_id → users.id; product_id → products.id |
| LAB-A | audit_events | 5 | 0 | Sin FK declarada para actor_id |
| LAB-B | users | 6 | 4 | Correo único; saldo no negativo; roles holder, operator, admin |
| LAB-B | vehicles | 5 | 3 | user_id → users.id; placa única |
| LAB-B | tariffs | 3 | 3 | Categoría única y tarifa positiva |
| LAB-B | crossings | 7 | 2 | vehicle_id → vehicles.id; user_id → users.id |
| LAB-B | ledger | 6 | 5 | user_id → users.id |
| LAB-B | audit_events | 5 | 0 | Sin FK declarada para actor_id |

Cada base contiene seis tablas y 32 columnas. Chiqui Market tiene cinco FK y VíaPass cuatro. En las cuatro bases se verificaron sus seis PK y sus 25 columnas NOT NULL declaradas no PK. Los detalles por columna y relación están en EV-DAT-01-009 y 010.

## Resultado esperado y observado

| Comprobación | LAB-A vulnerable | LAB-A secure | LAB-B vulnerable | LAB-B secure |
|---|---|---|---|---|
| Definiciones de tablas frente al esquema fuente | Coinciden | Coinciden | Coinciden | Coinciden |
| foreign_keys en conexión nativa | 1 | 1 | 1 | 1 |
| integrity_check | ok | ok | ok | ok |
| Excepciones de foreign_key_check | 0 | 0 | 0 | 0 |
| Registros huérfanos en FK declaradas | 0 | 0 | 0 | 0 |
| Excepciones de datos en consultas seleccionadas | 0 | 0 | 0 | 0 |
| Ensayos conformes al comportamiento esperado del baseline | 43/43 | 43/43 | 43/43 | 43/43 |
| Datos y SHA-256 del archivo sin cambios durante la ejecución final | Sí | Sí | Sí | Sí |

| Tipo de ensayo | Por base LAB-A | Por base LAB-B |
|---|---:|---:|
| PRIMARY KEY | 6 | 6 |
| NOT NULL | 25 | 25 |
| UNIQUE ordinario | 1 | 3 |
| FOREIGN KEY | 5 | 4 |
| CHECK | 6 | 4 |
| Unicidad específica de event_id | No aplica | 1 |
| Total | 43 | 43 |

Los 172 ensayos produjeron 171 rechazos esperados y una aceptación intencional: event_id duplicado en VíaPass vulnerable. Que este caso coincida con el baseline preparado no significa que el control sea satisfactorio.

En VíaPass secure se observó el índice unique_crossing_event y el error `UNIQUE constraint failed: crossings.event_id`. En vulnerable no existe ese índice y el duplicado se aceptó dentro de la transacción posteriormente revertida. El ensayo confirma la diferencia estructural de VP-04; el impacto sobre cargos debe comprobarse en LC-DAT-03.

Los datos existentes no presentaron excepciones en los controles seleccionados: dominio sintético de correo, roles admitidos, hashes no vacíos, existencias o saldos negativos, categorías vehiculares sin tarifa y titular del paso distinto al titular del vehículo.

## Evidencias y referencias cruzadas

El registro de evidencia conserva ubicación local, sistema, modo, commit, fecha, autor técnico y estado de revisión. Los archivos originales permanecen fuera de Git. Los nombres de archivo siguientes corresponden al lote identificado en la cabecera.

| Código | Descripción / archivo identificado | SHA-256 |
|---|---|---|
| EV-DAT-01-001 | baseline.json | 0065f90abacf43578a7c05014462bb47e65d647c42f91bbeb5452dca50d5a607 |
| EV-DAT-01-002 | fuentes.json | e0ee540cfd6212fad25907fed64f8ee13d6a73e59f210e3d606c969b775a208f |
| EV-DAT-01-003 | procedimiento.mjs | 6827e7535c2e3a4e15aec367ba08a662f363821686be26ca9c5c7d380b01a34e |
| EV-DAT-01-004 | LAB-A-vulnerable.json | 1a34579af40f7633e8475219e43312386c48712042a9a7274bd80e537571fb35 |
| EV-DAT-01-005 | LAB-B-vulnerable.json | 5723eab1f4ee4de9c224cf49295616f928f86f00a0e95bdd4ddd6eeff9818497 |
| EV-DAT-01-006 | LAB-A-secure.json | c0f8dca72f5258140e43c7c3b6651651d5c99df63d1341c3414145c3a4369780 |
| EV-DAT-01-007 | LAB-B-secure.json | 90a2dbe5728fc0bd3e6cac0353c33f6a47ad9cd48f92850779f83faa3ad6cde1 |
| EV-DAT-01-008 | resumen.json | ae51c88d7900a109019f36c529f292250119763589290ffa0b6a9045fa09071d |
| EV-DAT-01-009 | DICCIONARIO_DATOS.csv | d61b1f2d8b1a4c7a610bccc216bf81fd58bf331d480e99db780cf73d220ea181 |
| EV-DAT-01-010 | RELACIONES.csv | 85ebe9ae8cd59237cfaa57145e0345c63ec723581526b10d4da9cdb42a3245e1 |
| EV-DAT-01-011 | MATRIZ_PRUEBAS.csv | 0737651d7a5fcabdacd74cb30af28d5f32846e55cabd8e2b26c8bc208216b98f |

El manifiesto del lote también identifica las huellas del registro y de los originales. Su SHA-256 es `94f4e458602b4b6566d51ee5fab40b1d435fe017c585f178a84aacd23fe93d87`.

## Evaluación y conclusión

Las cuatro bases efectivas corresponden a los esquemas fuente revisados. Las restricciones declaradas respondieron conforme a los casos seleccionados; las conexiones nativas tenían las FK habilitadas, la integridad física resultó satisfactoria y no se observaron registros huérfanos en las relaciones declaradas ni excepciones en los datos seleccionados.

La ausencia intencional de unicidad de event_id en VíaPass vulnerable quedó corroborada mediante SQL directo. El modo corregido aplicó la restricción. Esta condición se referencia a VP-04 y LC-DAT-03; no se emite todavía una ficha de hallazgo ni una conclusión sobre cargos duplicados.

El resultado de LC-DAT-01 es satisfactorio para las comprobaciones generales de integridad estructural seleccionadas, con la excepción intencional de unicidad ya identificada. La evidencia no acredita seguridad integral ni cubre todas las reglas de negocio.

## Límites y asuntos para seguimiento

- SQLite utiliza afinidad de tipos; las tablas no son STRICT. Verificar NOT NULL y CHECK no demuestra por sí solo validación exhaustiva de tipos, formatos, fechas o precisión monetaria.
- Las FK declaradas no cubren audit_events.actor_id en ambos sistemas, ni vehicles.category o ledger.reference en VíaPass. Las consultas de categorías y titularidad comprobaron los datos existentes, no una restricción adicional sobre todas las inserciones futuras. Esta observación no se convierte automáticamente en hallazgo.
- La conciliación de pedidos, inventarios, saldos y movimientos y el efecto de operaciones fallidas corresponden a LC-DAT-02. La idempotencia y los cargos de VP-04 corresponden a LC-DAT-03. Copias y restauración corresponden a LC-DAT-04 y 05.
- Las pruebas SQL utilizaron una conexión de inspección con FK habilitadas; adicionalmente se comprobó la configuración de las conexiones nativas. No se probaron permisos de aplicación mediante estos ensayos directos.
- Las bases fueron inicializadas durante la preparación de este procedimiento. Una primera corrida modificó únicamente la representación del archivo al liberar transacciones de ensayo ya revertidas. Se corrigió el comprobador para envolver todos los SAVEPOINT en una transacción exterior revertida. También se corrigieron etiquetas de relación en la evidencia y se agregaron anexos. Los lotes preparatorios se conservaron y no se utilizan como resultado final; el lote válido está identificado en la cabecera.
- El árbol de trabajo contiene cambios locales. La evidencia conserva la identificación por huella de las fuentes y una copia del procedimiento, sin atribuir dichos cambios al commit de referencia.

## Revisión

| Control | Estado |
|---|---|
| Ejecución técnica y elaboración | Terminadas por Codex con asistencia al responsable asignado |
| Validación de Jhamil Calixto Mamani Quea | Pendiente; sin firma ni fecha atribuida |
| Revisión independiente de José Luis Gutiérrez Morales | Pendiente; sin firma ni fecha atribuida |
| Hallazgo emitido a partir de esta cédula | Ninguno |
| Aceptación del destinatario | No recibida ni atribuida |

Referencia de cierre: LC-DAT-01.
