# Criterios de evaluación

Los criterios operacionales de esta tabla definen un resultado comprobable. La asociación con normas es una correspondencia de trabajo, no una afirmación de certificación o cobertura completa.

| Criterio | Resultado esperado | Referencia orientadora |
|---|---|---|
| CTRL-ACC-01 | Entradas del usuario no modifican una consulta de autenticación; una contraseña errónea se rechaza | OWASP ASVS 5.0.0: inyección y autenticación; ISO/IEC 27002:2022, codificación segura |
| CTRL-ACC-02 | El usuario accede únicamente a recursos propios salvo autorización explícita | ASVS: autorización; ISO/IEC 27002:2022, restricción de acceso |
| CTRL-ACC-03 | Un titular no se asigna un rol administrativo ni registra pasos de operador | ASVS: autorización y lógica de negocio; ISO/IEC 27002:2022, privilegios |
| CTRL-COD-01 | Reseñas se representan como texto sin ejecutar HTML controlado por usuarios | ASVS: codificación y sanitización |
| CTRL-COD-02 | Precio y tarifa se obtienen del dato autorizado en el servidor | ASVS: lógica de negocio y validación |
| CTRL-DAT-01 | Un mismo evento de paso genera un solo registro y un cargo | Regla funcional de VíaPass y consistencia transaccional |
| CTRL-DAT-02 | Saldo y existencias no quedan negativos; movimientos concilian con el saldo | Reglas funcionales y restricciones SQL |
| CTRL-ACC-04 | Operaciones de cambio usan métodos apropiados y token CSRF válido | ASVS: seguridad de navegador y sesiones |
| CTRL-COD-03 | Una exportación no interpreta entradas de usuario como fórmulas | CWE-1236 y tratamiento de salidas |
| CTRL-INF-01 | Interfaces de depuración y archivos privados no quedan accesibles fuera de su propósito | ASVS: configuración y protección de datos |
| CTRL-INF-02 | Las cabeceras de protección están presentes y son coherentes con la interfaz | ASVS: configuración de navegador |
| CTRL-DAT-03 | La copia/restauración preserva integridad, conteos y operaciones seleccionadas | ISO/IEC 27002:2022: respaldo de información |
| CTRL-GOB-01 | Los resultados están referenciados a una versión y los cambios pueden revisarse | ISO/IEC 27002:2022: cambios y pruebas de seguridad |
| CTRL-SUM-01 | El inventario distingue dependencias instaladas, runtime y fixtures, con fuentes verificables | Inventario técnico y revisión de vulnerabilidades |

## Aplicación de las referencias

[OWASP ASVS 5.0.0](https://asvs.owasp.org/) ofrece requisitos verificables para aplicaciones web. Al elaborar un papel se selecciona el requisito exacto de esa edición y se conserva el identificador completo; este catálogo inicial no inventa numeración de requisitos.

[ISO/IEC 27002:2022](https://www.iso.org/standard/75652.html) orienta la selección de controles de seguridad. El equipo utiliza el texto autorizado de la norma para su referencia específica. Las guías y normas voluntarias no se presentan automáticamente como leyes bolivianas.

[CWE-1236](https://cwe.mitre.org/data/definitions/1236.html) describe la neutralización incorrecta de elementos de fórmula en CSV. [CWE-472](https://cwe.mitre.org/data/definitions/472.html) permite contextualizar la confianza indebida en parámetros web que se asumen inmutables. El duplicado de pasos es una falla de unicidad de negocio; no se denomina evasión de autenticación por repetición de credenciales.

## Evaluación del riesgo

Calificar probabilidad e impacto con la escala acordada en PL y el contexto del laboratorio. Diferenciar impacto demostrado sobre datos sintéticos de impacto potencial en un entorno productivo equivalente. La presencia de una cabecera ausente no recibe por sí sola el mismo riesgo que un acceso a pedidos ajenos. No se asigna un CVSS sin documentar vector y fundamento.

## Dependencias y versiones

Este proyecto no instala paquetes npm de producción. El análisis de suministro revisa `package-lock.json`, Node, PHP, módulos y procedencia de imágenes/acciones CI. No se inventa una vulnerabilidad npm o un CVE a partir de noticias. Un aviso se relaciona solo después de comprobar versión, plataforma, uso y condiciones de exposición.
