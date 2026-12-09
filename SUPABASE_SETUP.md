# Preparar Supabase

La aplicación actual se ejecuta como DEMO local. El esquema que sigue prepara Auth, PostgreSQL, Storage, Realtime y RLS, pero solo crear las variables de entorno **no activa todavía cuentas ni sincronización en las pantallas**. Primero hay que crear y configurar el proyecto y luego conectar las pantallas a esos servicios.

## 1. Crear el proyecto

1. Crear un proyecto Supabase propio.
2. En **SQL Editor**, abrir `supabase/schema.sql`, pegar su contenido y ejecutarlo.
3. Revisar que se hayan creado las tablas, las políticas RLS y el bucket privado `twogether-media`.
4. En la configuración de Auth, elegir los métodos de inicio de sesión y las URLs de redirección que vaya a usar la aplicación.

El esquema está escrito para un proyecto nuevo. Si ya existen tablas con estos nombres y otro formato, revisar el esquema antes de ejecutarlo.

## 2. Configurar el entorno local

1. Copiar `.env.example` a `.env.local` en la carpeta que contiene `package.json`.
2. En Supabase, abrir **Project Settings → API** y copiar la URL del proyecto y la clave pública `anon`/`publishable` en las dos variables del archivo.
3. Guardar `.env.local` y reiniciar `npm run dev`.

No colocar claves `service_role` o `secret` en variables `NEXT_PUBLIC_*`, en el navegador, en capturas ni en el chat. El archivo `.env.local` está excluido de Git. Si una clave secreta se comparte por error, revocarla y generar otra en el panel del servicio.

## 3. Cuentas por correo

Para pruebas, Supabase ofrece envío de correo con límites y destinatarios restringidos. Antes de permitir registros de cualquier persona, configurar un proveedor SMTP propio y probar confirmación, recuperación de contraseña y redirecciones.

## Lo que aún falta en el código

- El cliente de navegador/servidor y el refresco de sesión para Next.js están preparados en `lib/supabase/`, `proxy.ts` y `.env.example`.
- El formulario visible de Perfil sigue creando perfiles de prueba locales; no es un formulario de registro de Supabase.
- Recuerdos, calendarios e invitaciones de la interfaz todavía usan la DEMO local.
- Antes de activar cuentas reales, hay que conectar cada consulta y mutación al usuario autenticado y comprobar las políticas con dos cuentas distintas.
- `supabase/schema.sql` necesita ejecutarse y probarse en un proyecto propio; esta revisión local no puede verificar el resultado de una migración hospedada.
