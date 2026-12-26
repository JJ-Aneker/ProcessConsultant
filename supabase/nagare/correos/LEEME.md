# Correos de Supabase Auth · Nagare

Generados con `npm run nagare:plantillas` (scripts/plantillas-correo-auth.js). No los
edites a mano: cambia el script y vuelve a generarlos.

Dónde se pegan: Supabase → proyecto **nagare** → Authentication → Emails → Templates.
En cada plantilla: copia el **asunto** en «Subject» y el contenido entero del archivo
en «Message body» (pestaña Source / HTML). Guarda cada una.

| Plantilla en Supabase | Asunto | Archivo |
|---|---|---|
| Confirm signup | Confirma tu correo para Nagare | `confirmar-alta.html` |
| Invite user | Te han invitado a Nagare | `invitacion.html` |
| Reset Password | Elige una contraseña nueva para Nagare | `recuperar-contrasena.html` |
| Magic Link | Tu enlace para entrar en Nagare | `enlace-acceso.html` |
| Change Email Address | Confirma tu nuevo correo en Nagare | `cambio-correo.html` |
| Reauthentication | Tu código de verificación de Nagare | `codigo-verificacion.html` |

Remitente (Authentication → Emails → SMTP Settings): `Nagare <hola@aneker.es>`.
