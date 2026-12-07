# Ficha de hallazgo — DAT-H01 (borrador no firmado)

| Campo | Registro |
|---|---|
| Referencia y título | DAT-H01. Un mismo evento de paso puede generar varios cargos en VíaPass (escenario VP-04) |
| Sistema, versión y ambiente | LAB-B VíaPass, modo vulnerable; contraste con modo corregido. Commit 93a673361d3a254faffdac4c8fd3999271635414 con modificaciones locales. Copias aisladas de bases sintéticas, loopback |
| Papeles y evidencias de respaldo | LC-DAT-01 (EV-DAT-01-005, 007; ensayo estructural). LC-DAT-03: EV-DAT-03-006 a 010 y 012 (vulnerable), 015 a 019 y 021 (corregido); detalle numérico EV-DAT-03-024 |
| Autor, revisor y fechas reales | Elaboración: Codex, asistencia técnica para Jhamil Calixto Mamani Quea, ejecución del 7 de diciembre de 2026. Revisor: José Luis Gutiérrez Morales, pendiente. Sin firma ni aceptación del destinatario |
| Clasificación del riesgo y fundamento | Propuesta **media**, sujeta a revisión. Probabilidad media: un reenvío por reintento de red o de lector basta, sin habilidad especial. Impacto limitado y demostrado: Bs 8,00 por repetición sobre datos ficticios (Bs 32,00 en el ensayo). No se asigna CVSS ni se atribuye pérdida real |

Este defecto es intencional por diseño del laboratorio. Se documenta como caso de entrenamiento y no como vulnerabilidad descubierta en producción.

## Condición comprobada

En VíaPass vulnerable, el `event_id` E1 se aceptó cinco veces: el alta, dos reenvíos idénticos y dos reutilizaciones con datos incompatibles (otro vehículo, otra estación). Cada una creó un paso, un movimiento y un cargo de 800 centavos. El saldo de Lucía pasó de Bs 117,00 a Bs 109,00 en el primer reenvío. El esquema vulnerable no tiene el índice `unique_crossing_event`, y un INSERT SQL con un `event_id` repetido fue aceptado (ensayo revertido, LC-DAT-01).

## Criterio

CTRL-DAT-01: un mismo evento de paso genera un solo registro y un cargo. Un evento repetido con los mismos datos devuelve el registro previo; con otro vehículo o estación se rechaza (catálogo, escenario VP-04).

## Causa corroborada

La rama vulnerable omite la comprobación del evento previo y no declara la unicidad de `crossings.event_id`. Es una decisión del ejercicio, comprobada contra el esquema (EV-DAT-01-005) y el código fuente registrado (EV-DAT-03-002).

## Efecto observado y riesgo potencial

Efecto: cuatro cargos adicionales sobre el mismo evento, Bs 32,00 ficticios (dos reenvíos exactos más dos colisiones, Bs 16,00 cada grupo). La conciliación saldo/ledger siguió cuadrando, así que el desvío no se detecta con esa conciliación (LC-DAT-03, E-5).
Riesgo potencial: en un sistema equivalente, cobros repetidos al reintentar una operación. No se cuantificó impacto económico real ni se probó concurrencia.

## Recomendación

1. Declarar `UNIQUE` sobre `crossings.event_id` en el esquema.
2. Antes de cobrar, buscar el evento. Si existe con el mismo vehículo y estación, devolver el registro previo sin cargo (200). Si difiere, responder 409.
3. Hacer la inserción del paso y del movimiento en una sola transacción.
4. Añadir una prueba que cuente pasos, movimientos y saldo antes y después, no solo el código HTTP.
5. Conservar la rama vulnerable solo en el laboratorio de entrenamiento.

Estos controles ya existen en el modo corregido del repositorio; el auditor no los implementó.

## Comentarios del responsable

Pendiente. No se atribuye aceptación del destinatario.

## Acción, responsable y plazo

Pendiente de acordar. Este borrador no fija responsable ni fecha.

## Nueva prueba relacionada

[DAT_NUEVA_PRUEBA_01.md](DAT_NUEVA_PRUEBA_01.md)
