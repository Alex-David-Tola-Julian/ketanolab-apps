# Ketanolab · aplicaciones locales
Se incluyen datos ficticios y una base SQLite lista para usar. Requisitos: PHP 8.1 o posterior con PDO_SQLite. Desde la carpeta descomprimida abra dos terminales:
1. Catálogo: php -S 127.0.0.1:8091 -t public
2. Registro de liberaciones: php -S 127.0.0.1:8092 -t interno
Abra http://127.0.0.1:8091 y http://127.0.0.1:8092. Mantenga ambas aplicaciones en la interfaz de bucle local. El registro es de consulta para un solo operador local y carece de autenticación multiusuario.
Busque KL-128 en ambas aplicaciones y KL-127 en el registro. El catálogo muestra exclusivamente entregas con siete aprobaciones. El registro explica qué controles faltan. Cada vista permite filtrar, imprimir desde el navegador y descargar sus resultados en CSV.
La base se encuentra fuera de las dos raíces web. iniciar.py permite inicializar los 128 casos con Python 3 y SQLite. Para reproducir la corrida incluida ejecute php verificar_cli.php. El comando verifica el contenido generado por ambos módulos mediante CLI. verificar.py vuelve a ejecutar la verificación HTTP sobre copias servidas en puertos locales efímeros. Indique el ejecutable de PHP como primer argumento. Los informes de la corrida entregada están en evidencia/. Cada registro representa una combinación de decisiones, no una entrega histórica de la empresa.

## Despliegue en Vercel
Demostración en línea (datos ficticios): catálogo en https://ketanolab.vercel.app y registro en https://ketanolab.vercel.app/interno.
`api/catalogo.php` y `api/interno.php` llaman a las mismas funciones de `lib/app.php` que `public/` e `interno/`. `vercel.json` usa el runtime comunitario `vercel-php` y solo expone esas dos rutas; la base `data/releases.sqlite` y `lib/` se empaquetan con las funciones pero no se publican como archivos. La versión en línea carece de autenticación (hallazgo H-01): no cargue datos reales en ella.
