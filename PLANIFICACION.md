# Twogether · planificación de la primera versión

## Objetivo

Twogether es una aplicación para parejas con espacios individuales privados y un espacio compartido. La primera versión local permite probar sus pantallas y funciones principales; los perfiles locales se identifican claramente como DEMO y no simulan autenticación ni sincronización real.

## Arquitectura acordada

- **Next.js**: páginas y experiencia web adaptable a computadora y celular.
- **Supabase Auth**: cuentas y sesiones individuales.
- **PostgreSQL**: perfiles, espacios, miembros, invitaciones, recuerdos, calendarios y actividad.
- **Supabase Storage**: archivos multimedia en un bucket privado.
- **Supabase Realtime**: cambios del espacio compartido y actividad reciente.
- **Row Level Security (RLS)**: permisos aplicados por la base de datos.

## Espacios y permisos

### Espacio privado individual

Cada persona tendrá su perfil y recuerdos privados. Solo su cuenta podrá leer, editar o eliminar esos recuerdos y sus archivos.

### Espacio compartido

Un espacio tendrá como máximo dos integrantes. Ambas personas podrán ver recuerdos y calendarios compartidos, y agregar su propio contenido. En el diseño inicial, cada autora podrá editar o borrar los recuerdos que agregó. La actividad del espacio registrará quién hizo cada cambio.

## Invitaciones

La persona que crea el espacio podrá generar un enlace/código aleatorio de un solo uso con vencimiento. La aceptación requiere una cuenta iniciada y se validará en el servidor. La base de datos guardará el hash del código, verificará que el espacio tenga lugar y evitará que una cuenta pertenezca a más de un espacio.

## Archivos y sincronización

Fotos, videos y audios se guardarán en `Supabase Storage`, dentro de rutas privadas por persona o espacio. Las políticas de Storage comprobarán identidad y membresía.

Supabase Realtime comunicará cambios de recuerdos, calendarios y actividad del espacio compartido. Los recuerdos privados no se publicarán en el canal compartido.

## Modelo de datos preparado

- `profiles`: perfil relacionado con la cuenta de Auth.
- `couple_spaces` y `couple_members`: espacio e integrantes.
- `invitations`: hashes, vencimiento y estado de uso.
- `private_memories`: recuerdos individuales.
- `shared_memories`: recuerdos del espacio y autora.
- `shared_calendars` y `calendar_days`: calendarios sorpresa y sus puertas.
- `activity_log`: autor, acción, elemento y fecha, sin copiar el contenido privado.
- Bucket `twogether-media`: archivos privados.

El esquema y las políticas iniciales están en `supabase/schema.sql`. Falta aplicarlo a un proyecto Supabase real y conectar las pantallas a sus datos antes de ofrecer sincronización entre dispositivos.

## Estado actual de la demo

- Perfiles locales de prueba y selección entre perfiles en un navegador.
- Invitación simulada de un solo uso con vencimiento; solo funciona dentro de ese navegador.
- Recuerdos privados y compartidos, con texto, fotos, videos y audios locales.
- Calendarios sorpresa con una puerta diaria y una puerta final.
- Actividad local de operaciones compartidas.
- Distancia aproximada entre una lista de ciudades argentinas conocidas.

Todo se identifica como DEMO. No usar para guardar información que necesite privacidad o disponibilidad entre dispositivos.

## Orden para completar la conexión real

1. Crear el proyecto Supabase y aplicar `supabase/schema.sql`.
2. Configurar variables privadas del entorno local y el hosting.
3. Conectar alta, ingreso, salida y recuperación de cuenta con Supabase Auth.
4. Cambiar los perfiles locales de prueba por perfiles de Auth.
5. Conectar recuerdos privados y verificar RLS con dos cuentas.
6. Conectar espacios, invitaciones y recuerdos compartidos.
7. Conectar archivos privados y reglas de Storage.
8. Conectar calendarios y Realtime.
9. Probar cuentas separadas, invitaciones vencidas/usadas, permisos y tamaños móviles antes de publicar.
