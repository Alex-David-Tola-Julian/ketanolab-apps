# Verificación de corrección — DAT-NP01 (borrador no firmado)

| Campo | Registro |
|---|---|
| Referencia | DAT-NP01 |
| Hallazgo y papel inicial | [DAT-H01](DAT_HALLAZGO_01.md), LC-DAT-03 |
| Sistema y versión inicial | LAB-B VíaPass, modo vulnerable, commit 93a673361d3a254faffdac4c8fd3999271635414 con modificaciones locales |
| Sistema y versión corregida | LAB-B VíaPass, modo corregido, mismo commit y mismo lote de ejecución (2026-12-07T17-40-15-891Z) |
| Modo, datos y rol utilizados | Copias aisladas de las bases sintéticas; rol operador; vehículos 101 (Lucía) y 201 (Mateo); loopback |
| Autor, revisor y fechas reales | Codex, asistencia técnica para Jhamil Calixto Mamani Quea, 7 de diciembre de 2026. Revisor pendiente: José Luis Gutiérrez Morales |

## Control aplicado

Índice único `unique_crossing_event` sobre `crossings.event_id` y consulta del evento previo antes del cargo. El modo corregido ya los incorporaba; la prueba compara ambos modos con los mismos datos y no corrige el código.

## Procedimiento repetido

Mismas solicitudes en los dos modos, en este orden (LC-DAT-03, casos P01 a P06):

1. P01: alta de E1.
2. P02 y P03: reenvío idéntico de E1, dos veces.
3. P04: E1 con otro vehículo.
4. P05: E1 con otra estación.
5. P06: alta de E2.
6. Ensayo SQL independiente con INSERT duplicado, revertido.

En cada caso se registró respuesta HTTP, ID de paso devuelto, saldos, pasos y movimientos del evento antes y después. No se concluye idempotencia por el solo código HTTP.

## Evidencia inicial y posterior

| Caso | Vulnerable | Corregido |
|---|---|---|
| P01 alta de E1 | 201; cargo Bs 8,00 (EV-DAT-03-006) | 201; cargo Bs 8,00 (EV-DAT-03-015) |
| P02 reenvío | 201; cargo Bs 8,00 adicional (EV-DAT-03-007) | 200; ID 3 devuelto, marca de registro previo; Bs 0,00 (EV-DAT-03-016) |
| P03 reenvío | 201; cargo Bs 8,00 adicional | 200; Bs 0,00 (EV-DAT-03-017) |
| P04 otro vehículo | 201; cargo Bs 8,00 adicional | 409; Bs 0,00 (EV-DAT-03-018) |
| P05 otra estación | 201; cargo Bs 8,00 adicional | 409; Bs 0,00 (EV-DAT-03-019) |
| P06 alta de E2 | 201; cargo Bs 8,00 | 201; cargo Bs 8,00 |
| Pasos y movimientos de E1 | 5 y 5 | 1 y 1 |
| INSERT SQL duplicado | aceptado, revertido (EV-DAT-03-012) | rechazado: `UNIQUE constraint failed: crossings.event_id` (EV-DAT-03-021) |

Cifras: `LC-DAT-03_ANTES_DESPUES.csv` y `LC-DAT-03_MATRIZ_PRUEBAS.csv`.

## Resultado y cobertura

El control del modo corregido evitó los cuatro cargos adicionales y conservó el saldo y el estado lógico en los dos reenvíos y las dos colisiones. Los eventos distintos del mismo vehículo (E1 y E2) siguieron cobrándose, por lo que el control no bloquea operaciones válidas.

Cobertura: secuencial, HTTP más SQL, dos vehículos, una estación alternativa. No cubre concurrencia (dos solicitudes simultáneas con el mismo `event_id`), caída entre escrituras, ni producción.

## Conclusión y estado del hallazgo

Para los casos ejecutados, el control corregido funciona. Estado propuesto de DAT-H01: **corrección verificada en el modo corregido del laboratorio; hallazgo abierto en la rama vulnerable, que se conserva como material de entrenamiento**. Pendiente: validación del responsable y revisión independiente. Si el revisor lo exige, se añade un caso concurrente en una nueva prueba (DAT-NP02).
