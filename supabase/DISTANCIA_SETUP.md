# Activar Distancia compartida

La página Distancia usa Supabase Auth, las tablas de pareja ya existentes y la tabla `couple_locations` de esta función. Las otras secciones (Recuerdos, Calendario y Perfil) todavía conservan sus flujos de demostración.

## Antes de probar

1. En un proyecto Supabase nuevo, ejecutá `supabase/schema.sql` en SQL Editor. Si ese esquema ya está aplicado, no lo vuelvas a ejecutar: continuá con el paso siguiente.
2. Ejecutá `supabase/distance.sql`. Esta migración crea las ubicaciones, activa RLS y agrega `couple_locations` a la publicación `supabase_realtime` si está disponible.
3. En Authentication, habilitá Email y definí las URLs de sitio/redirección que vas a usar. Para registros reales, configurá el correo de confirmación; Supabase limita los correos de prueba del proyecto.
4. Copiá `.env.example` como `.env.local` junto a `package.json`. Completá `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` desde Project Settings → API. Reiniciá el servidor de desarrollo.

La aplicación no necesita una clave `service_role`: las consultas usan la sesión de cada persona y las políticas RLS. No compartas claves privadas ni contraseñas en el chat.

## Prueba con dos personas

1. En Chrome de escritorio, creá/iniciá sesión con la primera cuenta desde Distancia. Usá un correo al que puedas acceder y confirmalo si Supabase lo solicita.
2. Presioná **Crear espacio e invitación** y copiá el código de un solo uso que vence a las 48 horas.
3. En otro dispositivo o perfil de Chrome, iniciá sesión con la segunda cuenta y aceptá el código.
4. Cada persona selecciona su país, región (cuando exista) y ciudad en **Mi ubicación**, y la guarda. La otra tarjeta y el mapa deben actualizarse sin recargar.
5. Cambiá una ciudad y repetí la comprobación desde ambos dispositivos. Probá ciudades de países distintos.
6. Iniciá sesión con una tercera cuenta. No debe aparecer el espacio ni sus ubicaciones. Desde la interfaz, la cuenta sin vínculo solo ve la opción de crear o aceptar una invitación; la RLS también bloquea las consultas directas.

Para Chrome móvil, abrí la misma dirección de desarrollo desde el teléfono conectado a la misma red que la computadora (usando la dirección local de red del servidor), o usá el sitio publicado. La prueba en teléfono requiere que las URLs de Auth incluyan el origen que uses.

## Qué verifica la base

- Cada fila está asociada al `couple_id` y al `user_id` del integrante.
- RLS deja leer ubicaciones únicamente a integrantes de ese espacio y modificar cada fila solamente a su dueño.
- El servidor valida sesión, vínculo, país, región e identificador de ciudad; guarda las coordenadas del catálogo, no las coordenadas enviadas por el navegador.
- No hay lectura de GPS. La distancia es una aproximación en línea recta entre coordenadas de ciudades.
