# Arquitectura y decisiones

## Decisión implementada

La especificación académica previa proponía Laravel/PostgreSQL para Chiqui Market y Next/Supabase para VíaPass. Este repositorio contenía una aplicación PHP de consulta con SQLite. Para entregar dos laboratorios ejecutables y conservar esa facilidad de instalación se implementan **PHP nativo con PDO_SQLite** y **Node.js nativo con node:sqlite**. No se presentan como Laravel, Next, PostgreSQL o Supabase.

El cambio elimina cuentas cloud, migraciones remotas y servicios externos para los ejercicios. Conserva las superficies de código, datos, accesos, configuración, cambios y evidencia. Una futura migración a PostgreSQL/Supabase constituirá otro baseline y exigirá procedimientos específicos de RLS, permisos y funciones; esos controles no pueden evaluarse sobre este SQLite.

```mermaid
flowchart TB
  U[Navegador local del auditor] --> P[127.0.0.1:8081 PHP]
  U --> N[127.0.0.1:8082 Node]
  P --> A[(SQLite LAB-A)]
  N --> B[(SQLite LAB-B)]
  P --> E[Bitácora LAB-A]
  N --> F[Bitácora LAB-B]
  C[Código con modo corregido] --> S[8181 y 8182: datos separados]
  V[Vercel o preview local] --> D[HTML CSS JS estáticos]
  D --> M[Simulación en memoria del navegador]
```

## Límites de confianza

- El navegador entrega datos no confiables al backend. Las ramas corregidas autorizan el recurso y recalculan precios/tarifas.
- Las bases y sesiones permanecen fuera de la raíz estática. El servidor entrega únicamente HTML, CSS, JS y SVG conocidos.
- El modo vulnerable requiere `LAB_MODE=vulnerable` y `LAB_ALLOW_VULNERABLE=1`. Se rechazan entornos Vercel/production y hosts ajenos a localhost.
- Las cabeceras forwarded no se usan como autoridad de origen. El puerto de escucha nativo se fija a loopback; el modo contenedor requiere un indicador explícito y Compose publica solo loopback.
- La demostración no comunica con los laboratorios. La simulación conserva solo datos ficticios en memoria de la página.

## Modos y datos

| Propiedad | Vulnerable | Corregido | Vista pública |
|---|---|---|---|
| Objetivo | Reproducir escenarios intencionales | Comprobar las correcciones documentadas | Enseñar aspecto y recorrido |
| Datos | SQLite separado por aplicación | SQLite independiente del vulnerable | Objetos JS ficticios en memoria |
| Sesión | PHP / memoria Node | PHP / memoria Node | Identidad ficticia de UI |
| Acceso | Máquina local | Máquina local | Archivos estáticos |
| Evidencia válida | Prueba técnica del escenario | Nueva prueba del control | Diseño e interacción; no prueba del backend |

Las vulnerabilidades pertenecen al código de aplicación, no a una obligación de instalar versiones abandonadas. No hay dependencias npm de producción. Un resultado `npm audit` sin avisos no significa que estas aplicaciones sean seguras ni cubre PHP, Node o SQLite.

## Implementación y restricciones

No se implementan pagos, correo real, subida de archivos ejecutables, integración vial, barreras, cámaras, MFA, TLS local ni panel completo de vendedores. El flujo de compra no incluye claves de idempotencia; puede evaluarse como mejora adicional y no se atribuye su corrección al modo corregido. Los servidores nativos de desarrollo no son arquitectura productiva.

Los esquemas y programas permiten revisar permisos de aplicación y restricciones de integridad; SQLite no aporta usuarios/roles de servidor comparables a PostgreSQL. Las sesiones Node no sobreviven al reinicio. No hay una revisión formal de seguridad exhaustiva del modo corregido.

## Fuentes técnicas

- [Servidor de desarrollo PHP](https://www.php.net/manual/en/features.commandline.webserver.php): ejecución local y enrutamiento.
- [PDO_SQLite](https://www.php.net/manual/en/ref.pdo-sqlite.php): acceso al almacenamiento PHP.
- [SQLite en Node](https://nodejs.org/api/sqlite.html): módulo integrado; la versión efectiva se registra al ejecutar.
- [Runtimes Vercel](https://vercel.com/docs/functions/runtimes): PHP requiere un runtime comunitario; esta entrega evita esa dependencia publicando solo estáticos.
