# VíaPass — LAB-B

Aplicación Node.js 24 con base SQLite persistente. Un titular vincula placas ficticias `LAB-`, consulta saldo, simula recargas y revisa movimientos. Un operador registra pasos. El modo corregido toma la tarifa del servidor y utiliza una restricción única de evento para prevenir cargos repetidos.

## Estructura

| Archivo/carpeta | Función |
|---|---|
| `public/` | Interfaz de cuenta vehicular y operaciones |
| `server.mjs` | Servidor HTTP, sesión, permisos, API y archivos estáticos |
| `src/database.mjs` | Conexión SQLite, seed, hashes scrypt y bitácora |
| `database/schema.sql` | Usuarios, vehículos, tarifas, pasos, movimientos y eventos |
| `manage.mjs` | Inicialización y copia por CLI |
| `Dockerfile` | Ejecución opcional con Node 24 |

Las sesiones se guardan en memoria con vencimiento de una hora. Los importes son enteros en centavos BOB. Las contraseñas usan scrypt con sal aleatoria individual. El saldo inicial concilia con los movimientos del seed.

## API

| Ruta | Método | Uso |
|---|---|---|
| `/api/session`, `/api/health` | GET | Sesión/CSRF e integridad |
| `/api/login`, `/api/logout` | POST | Inicio y cierre de sesión |
| `/api/vehicles`, `/api/vehicles/{id}` | GET | Vehículos y detalle |
| `/api/vehicles` | POST | Vincular vehículo ficticio |
| `/api/tariffs` | GET | Tarifas de referencia |
| `/api/profile` | PATCH | Nombre; escenario de asignación de rol en modo vulnerable |
| `/api/topups` | POST | Recarga ficticia entre Bs 10 y Bs 500 |
| `/api/crossings` | GET / POST | Recorridos propios y registro por operador |
| `/api/ledger` | GET | Movimientos propios |
| `/api/report.csv` | GET | Exportación de datos de la cuenta |
| `/api/admin`, `/api/events` | GET | Consulta administrativa |
| `/api/debug` | GET | Escenario de información técnica; inexistente en modo corregido |

El servidor usa HTTP local, no TLS. La infraestructura observable corresponde al proceso y su configuración; no existe Supabase ni un servidor Nginx implementado aquí.

[Inicio y credenciales](../../README.md) · [Escenarios VP](../../docs/auditoria/02_ESCENARIOS.md) · [Arquitectura](../../docs/ARQUITECTURA.md)
