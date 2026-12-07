# Ketanolab Apps

Dos aplicaciones funcionales para una auditoría académica de sistemas: **Chiqui Market**, un mercado electrónico en PHP, y **VíaPass**, un sistema de cuentas vehiculares en Node.js. Incluyen login, perfiles, datos sintéticos, base de datos persistente y operaciones de negocio.

| Aplicación | Tecnología implementada | Laboratorio vulnerable | Modo corregido |
|---|---|---|---|
| [Chiqui Market](apps/chiqui-market/README.md), LAB-A | PHP nativo, PDO y SQLite | http://127.0.0.1:8081 | http://127.0.0.1:8181 |
| [VíaPass](apps/viapass/README.md), LAB-B | Node.js 24, HTTP y SQLite integrado | http://127.0.0.1:8082 | http://127.0.0.1:8182 |
| [Demostración visual](docs/DEMO_VERCEL.md) | HTML, CSS y JavaScript, estado en memoria | No ejecuta escenarios vulnerables | http://127.0.0.1:4173 |

El laboratorio vulnerable es deliberadamente inseguro y se ejecuta exclusivamente en la máquina del equipo, con bases ficticias. El modo corregido corrige los escenarios documentados; no representa una garantía general de seguridad ni un producto certificado. La demostración pública está separada de ambos backends.

## Empezar

Requisitos: Node.js **24.x** y PHP **8.2 o posterior** con `pdo_sqlite`. No se necesitan paquetes npm de aplicación ni un servidor de base de datos externo. Docker es opcional.

```sh
npm ci --ignore-scripts
npm run lab
```

En Windows los comandos usan `PHP_BIN` si está definido; en caso contrario buscan primero una copia portátil en `runtime/tools/php/php.exe` y después `C:/xampp/php/php.exe`. La copia portátil debe incluir su propio `php.ini` con `pdo_sqlite` habilitado y permanece fuera de Git. Si PHP está en otro lugar, define `PHP_BIN` antes de ejecutar. En PowerShell:

```powershell
$env:PHP_BIN = 'C:/ruta/php/php.exe'
npm run lab
```

Abre los puertos 8081 y 8082. `Ctrl+C` detiene ambos servidores. En otra terminal puedes iniciar el modo corregido en los puertos 8181 y 8182:

```sh
npm run secure
```

`npm start` arranca el modo corregido por defecto. Los datos de ambos modos permanecen separados en `runtime/vulnerable/` y `runtime/secure/`. Las bases se crean automáticamente en el primer inicio.

## Cuentas ficticias

Contraseña de todas las cuentas: **`Practica-2026!`**. Se guardan hashes de contraseña, no contraseñas en claro. Estos usuarios pertenecen únicamente al conjunto sintético de este repositorio.

| Correo | Chiqui Market | VíaPass |
|---|---|---|
| lucia@example.test | Compradora, pedidos propios | Titular, vehículos 101 y 102 |
| mateo@example.test | Comprador, pedido 1002 | Titular, vehículo 201 |
| tienda@example.test | Perfil vendedor, sin módulo comercial de administración en esta entrega | No existe |
| operador@example.test | No existe | Operador de pasos |
| admin@example.test | Administración y reportes | Administración y consulta de usuarios |

La documentación es la referencia de credenciales; las pantallas de aplicación conservan un login normal.

## Recorridos de negocio

- **Chiqui Market:** buscar y filtrar → añadir a bolsa → ingresar → confirmar pedido → consultar detalle → publicar reseña → editar perfil. El pago es ficticio y el inventario se descuenta en una transacción.
- **VíaPass:** ingresar como titular → vincular vehículo → recargar saldo ficticio → consultar movimientos. El operador registra un evento de paso y el sistema cobra la tarifa. En modo corregido la repetición del evento no genera otro cargo.

## Auditoría

Comienza por el [documento maestro](docs/auditoria/00_DOCUMENTO_MAESTRO.md), el [catálogo de escenarios](docs/auditoria/02_ESCENARIOS.md) y la [distribución de trabajo](docs/auditoria/03_EQUIPO_Y_PROGRAMAS.md). Hay dieciséis escenarios intencionales con prueba y corrección, además de pruebas de controles satisfactorios.

El equipo documenta sus resultados con las [plantillas de cédula, hallazgo y nueva prueba](docs/auditoria/plantillas/README.md). Un escenario preparado no es un hallazgo emitido: se convierte en tal tras ejecutarlo, conservar evidencia y revisar su conclusión.

```mermaid
flowchart LR
  A[Alcance y baseline] --> B[Programa de auditoría]
  B --> C[Prueba local y evidencia]
  C --> D[Cédula y conclusión]
  D --> E[Hallazgo validado]
  E --> F[Mismo caso en modo corregido]
  F --> G[Informe manual y plan de acción]
```

## Comandos

| Comando | Resultado |
|---|---|
| `npm run lab` | Dos aplicaciones vulnerables con activación explícita, solo loopback |
| `npm run secure` | Dos aplicaciones con los controles corregidos |
| `npm test` | Pruebas funcionales y contraste de los dos modos |
| `npm run check` | Sintaxis PHP/JavaScript y enlaces locales |
| `npm run preview` | Demostración visual segura en puerto 4173 |
| `npm run build:preview` | Genera únicamente los archivos estáticos de `dist/` |
| `npm run baseline` | Manifiesto de versiones, commit y hashes para el expediente |
| `npm run audit:dat01` | Inspección estructural local de las cuatro bases; evidencia DAT y pruebas SQL revertidas |
| `npm run capture -- --system=LAB-A --mode=vulnerable --path=/api/products --paper=LC-COD-01` | Respuesta HTTP local identificada y con huella para evidencia |

## Restaurar datos de práctica

Detén los servidores antes de restablecer o restaurar. Los siguientes comandos afectan exclusivamente al modo seleccionado:

```sh
npm run reset -- --mode=vulnerable --confirm=RESET
npm run backup -- --mode=vulnerable
npm run restore -- --mode=vulnerable --from=backups/vulnerable/NOMBRE_DE_COPIA --confirm=RESTORE
```

La copia utiliza `VACUUM INTO` de SQLite. El procedimiento completo y las comprobaciones de conteos, saldos e integridad están en [operación del laboratorio](docs/OPERACION.md). Las sesiones Node son efímeras; para invalidar todas, reinicia ese servidor. Las sesiones PHP de prueba se eliminan al restablecer el modo.

## Docker opcional

```sh
docker compose --profile lab up --build
docker compose --profile secure up --build
```

Los puertos publicados se vinculan a `127.0.0.1`, los procesos no corren como root y cada modo tiene volúmenes distintos. Las imágenes se identifican por línea; antes del baseline Docker registra el digest real. No se publican los contenedores en Internet.

## Demostración para Vercel

La configuración raíz publica solo `dist/`, sin PHP, SQLite, API ni archivos del laboratorio. El login de la demostración abre una identidad ficticia fija; las operaciones se simulan en memoria del navegador y se reinician al recargar. Sigue la [guía de Vercel](docs/DEMO_VERCEL.md). No se ha ejecutado un despliegue desde este trabajo.

## Estructura

```text
apps/chiqui-market/   aplicación PHP, esquema, frontend y administración CLI
apps/viapass/         aplicación Node, esquema, frontend y administración CLI
apps/preview/         portada pública de las dos demostraciones
shared/               estilos, cliente web, datos simulados y fuentes de ilustración
scripts/              inicio, copias, baseline, evidencia y build estático
tests/                pruebas HTTP reproducibles de los controles
docs/                 arquitectura, operación, entrega y auditoría
legacy/               aplicación anterior conservada con sus archivos originales
runtime/              datos locales ignorados por Git
artifacts/            evidencia local ignorada por Git
```

Se conserva el trabajo previo de Alex en [legacy/catalogo-liberaciones](legacy/catalogo-liberaciones/README.md). La [decisión de arquitectura](docs/ARQUITECTURA.md) explica las diferencias entre esta implementación y la especificación inicial Laravel/PostgreSQL/Next/Supabase.
