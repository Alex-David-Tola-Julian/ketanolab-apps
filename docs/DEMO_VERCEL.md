# Demostración visual segura en Vercel

La raíz del repositorio contiene `vercel.json`. El build ejecuta `npm run build:preview` y publica exclusivamente `dist/`. No ejecuta PHP ni Node como funciones de aplicación; no contiene archivos SQL, bases, claves, sesiones o endpoints de laboratorio.

## Probar antes de publicar

```sh
npm run preview
```

Visita http://127.0.0.1:4173. La portada enlaza `/chiqui-market/` y `/viapass/`. El login de cada demo utiliza una cuenta sintética fija, con campos de credenciales de solo lectura. No se solicitan credenciales reales. Los cambios se pierden al recargar.

El mercado permite navegar, filtrar, añadir a bolsa y simular compras. VíaPass permite navegar, simular recargas, consultar vehículos y descargar movimientos ficticios. El registro de pasos como operador permanece en el laboratorio técnico local.

## Configuración de publicación

1. Importar `Alex-David-Tola-Julian/ketanolab-apps` en Vercel.
2. Mantener como Root Directory la raíz del repositorio.
3. Framework: Other; Node.js 24.x para el build.
4. Build Command: `npm run build:preview`.
5. Output Directory: `dist`.
6. No definir variables de laboratorio ni conectar bases reales.
7. Verificar las tres rutas públicas y la ausencia de `/api/debug`, `/api/login`, `/runtime/` y `/legacy/`.

La configuración anterior de funciones PHP se preserva únicamente dentro de `legacy/`, que queda excluido del build. Si ya existe un proyecto Vercel enlazado, revisar sus ajustes de Framework, Root Directory y Output Directory para que no anulen esta configuración.

Esta entrega prepara la publicación y no acredita un despliegue, dominio, URL pública o fecha de puesta en producción.
