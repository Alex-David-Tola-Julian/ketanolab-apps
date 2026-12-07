# Equipo y programas de trabajo

La distribución conserva los seis dominios del expediente académico. Cinco procedimientos por integrante representan cobertura de trabajo, no una cuota de hallazgos. Una misma causa se consolida y las pruebas repetidas entre dominios se referencian.

| Integrante | Dominio / papeles | Responsabilidad y casos |
|---|---|---|
| Omar Quispe Vargas | ACC, LC-ACC-01 a 05 | Coordinación, login, sesiones, pertenencia y privilegios; CM-01, CM-02, CM-05, CM-07, VP-01, VP-02, VP-05 |
| José Luis Quispe Vargas | COD, LC-COD-01 a 05 | Código, HTML no confiable, precios, tarifas, CSV y manual; CM-03, CM-04, VP-03, VP-06 |
| Amílcar Quispe Santos | SUM, LC-SUM-01 a 05 | Inventario, runtimes, lockfile, imágenes, avisos y revisión de riesgos; sin inventar CVE o dependencias |
| Jhamil Calixto Mamani Quea | DAT, LC-DAT-01 a 05 | Esquemas, integridad, cargos únicos, copias, restauración y conciliación; CM-04 y VP-04 |
| Alex David Tola Julián | INF, LC-INF-01 a 05 | Superficies, puertos, archivos, cabeceras, contenedores y separación pública; CM-06, CM-08, VP-07, VP-08 |
| José Luis Gutiérrez Morales | GOB, LC-GOB-01 a 05 | Alcance, criterios, versiones, cambios, revisión, comunicaciones y trazabilidad de manual |

## Procedimientos por dominio

| Referencia | Procedimiento / evidencia |
|---|---|
| LC-ACC-01 | Login correcto/incorrecto, CM-01 y evidencia de sesión |
| LC-ACC-02 | Pertenencia de pedido y vehículo: dos titulares y recursos propios/ajenos |
| LC-ACC-03 | Rol, asignación de atributos y operación privilegiada |
| LC-ACC-04 | CSRF, cambio por GET, cierre de sesión y acceso posterior |
| LC-ACC-05 | Reportes, bitácoras y rutas administrativas por perfil |
| LC-COD-01 | Flujo de entradas desde formulario/API hasta consulta y salida |
| LC-COD-02 | Persistencia y representación de reseñas, con nueva prueba |
| LC-COD-03 | Cálculo de precio/tarifa y validación de cantidades |
| LC-COD-04 | Neutralización de CSV y manejo de errores |
| LC-COD-05 | Revisión de correcciones y reglas concretas para el manual |
| LC-SUM-01 | Inventario efectivo de runtimes, extensiones, imágenes y acciones CI |
| LC-SUM-02 | Lockfile, procedencia y ausencia/presencia real de paquetes externos |
| LC-SUM-03 | Avisos oficiales aplicables a versiones verificadas |
| LC-SUM-04 | Configuración de ejemplo, credenciales ficticias y exclusiones de Git/build |
| LC-SUM-05 | Reproducibilidad desde clon limpio y baseline de componentes |
| LC-DAT-01 | Restricciones, relaciones y datos sintéticos de ambos esquemas |
| LC-DAT-02 | Inventario, saldos, total de pedido y movimiento transaccional |
| LC-DAT-03 | Repetición de paso, restricción única y diferencias de saldo |
| LC-DAT-04 | Copia consistente, integridad y hashes |
| LC-DAT-05 | Restauración aislada, conciliación y tiempo observado |
| LC-INF-01 | Interfaz de escucha y puertos publicados |
| LC-INF-02 | Raíz estática, bases privadas y bloqueo de rutas |
| LC-INF-03 | Cabeceras y exposición de depuración |
| LC-INF-04 | Proceso/usuario, variables y configuración Compose efectivamente utilizada |
| LC-INF-05 | Build público sin API y límites de responsabilidad de Vercel |
| LC-GOB-01 | Autorización, alcance, objetos y exclusiones |
| LC-GOB-02 | Matriz riesgo/control/programa/evidencia |
| LC-GOB-03 | Baseline, commits, cambios y revisión independiente |
| LC-GOB-04 | Identificación, conservación y acceso a evidencias |
| LC-GOB-05 | Comunicación, matriz de acciones y correspondencia del manual |

## Revisión y consolidación

Omar y Alex revisan accesos/infraestructura de manera cruzada. José Luis Quispe y Amílcar revisan código/suministro. Jhamil y José Luis Gutiérrez revisan datos/gobierno. El autor no se autoaprueba; los acuerdos de revisión y la fecha real quedan en el control del expediente.

Cada responsable entrega cédulas, índice de evidencia, conclusión y referencias. Omar consolida el informe; Amílcar integra riesgos; José Luis Quispe integra el manual con aportes de los otros dominios. La aceptación de la empresa se registra únicamente al recibirse.
