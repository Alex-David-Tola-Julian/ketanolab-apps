# Chiqui Market — LAB-A

Mercado electrónico funcional en PHP nativo con PDO_SQLite. Incluye doce productos de dos tiendas, compradores distintos, carrito, compra ficticia, pedidos, reseñas, edición de perfil y reporte administrativo. El perfil vendedor existe en el conjunto de usuarios, pero no se implementa un panel de mantenimiento de catálogo en esta entrega.

## Estructura

| Archivo/carpeta | Función |
|---|---|
| `public/` | HTML, CSS, JavaScript e ilustraciones locales; única superficie estática |
| `router.php` | Control local, sesión, cabeceras y enrutamiento |
| `src/app.php` | Datos, autenticación, autorización y operaciones |
| `database/schema.sql` | Esquema y restricciones |
| `manage.php` | Inicialización y copia SQLite por CLI |
| `Dockerfile` | Alternativa de ejecución con PHP 8.4 |

El esquema contiene `users`, `products`, `orders`, `order_items`, `reviews` y `audit_events`. Las contraseñas usan `password_hash`. La base y las sesiones quedan fuera de `public/`.

## API

| Ruta | Método | Uso |
|---|---|---|
| `/api/session`, `/api/health` | GET | Sesión/CSRF e integridad de datos |
| `/api/login`, `/api/logout` | POST | Inicio y cierre de sesión |
| `/api/products?q=` | GET | Catálogo y búsqueda |
| `/api/orders`, `/api/orders/{id}` | GET | Pedidos y detalle |
| `/api/checkout` | POST | Compra ficticia, precio e inventario |
| `/api/reviews` | GET / POST | Consulta/publicación de reseñas |
| `/api/profile` | PATCH | Datos del usuario autenticado |
| `/api/profile/email?email=` | GET | Escenario CM-05; deshabilitado en modo corregido |
| `/api/reports` | GET | Reporte administrativo |
| `/api/events` | GET | Bitácora para administrador |
| `/api/debug` | GET | Escenario CM-06; inexistente en modo corregido |

Los POST/PATCH corregidos requieren el token entregado por `/api/session` en `X-CSRF-Token`. El login rota el identificador de sesión y entrega un nuevo token.

[Inicio y credenciales](../../README.md) · [Escenarios CM](../../docs/auditoria/02_ESCENARIOS.md) · [Arquitectura](../../docs/ARQUITECTURA.md)
