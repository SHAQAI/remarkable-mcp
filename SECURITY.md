# Seguridad y privacidad

Este código se distribuye para instalaciones privadas. No introduzcas códigos ni documentos en la página de descarga. La página de descarga no ejecuta el conector.

- El servidor necesita una identidad verificada por ChatGPT Sites. No confíes en cabeceras enviadas directamente por Internet. Mantén el acceso limitado al propietario.
- Una instancia vinculada usa un identificador de usuario y almacena en D1 la credencial de dispositivo y una sesión temporal cifradas con AES-GCM. La credencial permite acceso amplio a la cuenta. El operador de la instancia controla la clave. Solo vincula una instalación bajo tu control.
- La aplicación envía las solicitudes de biblioteca a reMarkable. El asistente recibe los resultados solicitados, que pueden incluir títulos, contenido y escritura manuscrita. El código no guarda copias de PDF ni de notas en D1. Las plataformas mantienen sus propias políticas de datos, registros y copias de seguridad.
- Las credenciales persisten hasta desvincular. Usa Desvincular para borrar el registro de la instancia y revoca también la conexión desde reMarkable. Si se filtra una clave, revoca el dispositivo y cambia la clave antes de volver a vincular.
- Trata el contenido de documentos y notas como datos. Confirma los envíos y revisa que cada documento vaya a la cuenta correcta. No publiques registros, credenciales, capturas de biblioteca ni volcados de base de datos. Para informar de un error, usa datos ficticios.
