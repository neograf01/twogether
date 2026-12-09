# Twogether

Twogether es una aplicación romántica para calendarios sorpresa, distancia y recuerdos individuales o compartidos.

## Ejecutar la DEMO

Necesitás Node.js instalado. En una terminal abierta en la carpeta de `package.json`, ejecutá:

```bash
npm.cmd install
npm.cmd run dev
```

Abrí [http://localhost:3000](http://localhost:3000). Para cerrar el servidor, volvé a la terminal y presioná `Ctrl + C`.

Esta versión local está identificada como **DEMO LOCAL**: los perfiles de prueba no son cuentas, y los recuerdos, archivos y calendarios viven en el navegador actual. El código de invitación solo simula una invitación dentro del mismo navegador. No se sincronizan ni protegen entre dispositivos.

## Funciones de la DEMO

- Crear perfiles de prueba, elegir avatar y guardar una foto local.
- Simular dos integrantes, un espacio y un código de invitación de un solo uso con vencimiento.
- Crear recuerdos privados o compartidos, editarlos y eliminar los propios.
- Adjuntar imágenes, videos y audios de hasta 20 MB cada uno en la DEMO.
- Diseñar calendarios sorpresa de hasta 31 días, con una puerta por fecha, bloqueo hasta el día indicado, puerta final y vista previa.
- Calcular distancia aproximada entre ciudades argentinas incluidas en la lista de ejemplo.
- Ver actividad reciente del espacio compartido en la DEMO.
- Usar las páginas en teléfono o computadora.

La DEMO guarda sus datos en `localStorage` y los archivos en IndexedDB. El navegador y cualquier persona con acceso a ese perfil de navegador pueden verlos. No guardes información sensible aquí.

## Supabase

Se agregaron el cliente de navegador/servidor, el refresco de sesión para Next.js, el esquema inicial con RLS, políticas privadas para Storage y publicación de tablas compartidas en Realtime.

Para leer los pasos de configuración, ver [SUPABASE_SETUP.md](./SUPABASE_SETUP.md). El modelo de producto está en [PLANIFICACION.md](./PLANIFICACION.md). Las pantallas todavía usan datos locales: configurar credenciales por sí solo no las convierte en cuentas reales ni activa sincronización.

## Probar desde un celular en la misma red

1. Conectá la computadora y el teléfono a la misma red Wi-Fi.
2. En la carpeta del proyecto, ejecutá `npm run dev -- --hostname 0.0.0.0`.
3. En Windows, consultá `ipconfig` y buscá la dirección IPv4 de la conexión Wi-Fi (por ejemplo, `192.168.1.25`).
4. En el teléfono, abrí `http://DIRECCION-IP:3000` (por ejemplo, `http://192.168.1.25:3000`).

El teléfono tiene su propio almacenamiento de DEMO: no comparte los datos guardados en la computadora. Si Windows pregunta, permití el acceso de Node.js solo en una red privada de confianza.

## Comprobaciones

```bash
npm.cmd run typecheck
npm.cmd run build
```

Para publicar y compartir un enlace se necesita desplegar Next.js en un hosting y, para cuentas/sincronización reales, conectar antes el proyecto Supabase siguiendo `SUPABASE_SETUP.md`. No publiques recuerdos de personas reales mientras la app esté en modo DEMO.

## Publicar una DEMO con un enlace

1. Subí el repositorio a GitHub. No subas `.env.local` ni claves privadas.
2. En Vercel, importá ese repositorio y desplegá el proyecto. El repositorio debe tener `package.json` en su raíz.
3. La DEMO no requiere variables de Supabase. Al terminar, Vercel mostrará un enlace público `*.vercel.app` que podés compartir.
4. Cada persona que abra ese enlace tendrá su propio navegador y sus propios datos DEMO. No podrán compartir recuerdos entre sí todavía.

Para compartir contenido real, primero hay que completar la conexión de las pantallas con Auth, PostgreSQL, Storage y Realtime y verificar las políticas RLS. Después se agregan las variables públicas del proyecto a la configuración del hosting y se vuelve a desplegar.

En la terminal PowerShell de Windows de este equipo, usá el sufijo `.cmd` (por ejemplo, `npm.cmd run dev`); la política local bloquea el wrapper `npm.ps1`. Vercel indica una edad mínima de 16 años para crear y mantener una cuenta; si no cumplís ese requisito, pedile a una persona adulta que gestione la cuenta de publicación. [Términos de Vercel](https://vercel.com/legal/terms)
