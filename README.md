# remarkable MCP · 2.0.0

Servidor MCP independiente para enviar documentos y leer anotaciones de reMarkable desde un asistente compatible. Esta edición se instala en una instancia privada de ChatGPT Sites con identidad autenticada y almacenamiento D1. No tiene afiliación con reMarkable ni con OpenAI. Usa una API no oficial que puede cambiar. Consulta las condiciones aplicables antes de conectarte.

## Probar el código sin usar una cuenta

Usa Node.js 22 o 24, npm y Bash (también en WSL). Extrae el ZIP, abre la carpeta remarkable-mcp y ejecuta:

    npm ci --ignore-scripts
    npm test
    npm run build

Las pruebas funcionan con datos sintéticos. Verifican el catálogo MCP, las peticiones sin identificar, el origen de la vinculación, la generación de PDF, los duplicados, los trazos visibles, los subrayados y las páginas fuera de rango. El paquete se compila en dist/server/index.js. Compilar no conecta una cuenta ni publica un servicio.

## Crear una instalación privada

1. Crea un proyecto de ChatGPT Sites privado con soporte para Worker ESM, MCP y D1. Copia el código en la raíz y conserva el ID que la plataforma asigna a ese proyecto. El archivo hosting.example.json muestra la estructura de .openai/hosting.json. Sustituye el marcador por el ID de tu propio proyecto y conserva cualquier otro campo requerido por el proveedor.
2. Configura DB como enlace D1 y REMARKABLE_KEY como secreto del servidor. Genera 32 bytes aleatorios codificados en base64, por ejemplo con `openssl rand -base64 32` en una terminal privada. Usa una clave diferente por instalación. No la pegues en el chat ni la guardes en el repositorio. Se necesita para volver a abrir las sesiones guardadas.
3. Ejecuta npm run build con el manifiesto ya configurado. Publica como sitio privado con el flujo de Sites. El servidor expone POST /mcp. No despliegues el Worker directamente en una dirección pública: depende de que el proveedor valide el acceso y establezca la cabecera de identidad sin aceptar valores del cliente.
4. Abre tu propia página, selecciona «Obtener código en reMarkable», entra en la web oficial y pega el código temporal solo en tu formulario privado. Las credenciales de Google se introducen únicamente en Google.
5. Abre el plugin personal asociado al proyecto en ChatGPT. Instálalo si hace falta. En un chat nuevo pide «Comprueba la conexión con reMarkable». Si tu cuenta no ofrece Sites con MCP, la compilación local sirve para desarrollar y probar el código, pero no instala un plugin en ChatGPT.

## Herramientas

| Nombre | Ejemplo |
| --- | --- |
| estado_remarkable | Comprueba si la biblioteca está vinculada. |
| buscar_documentos | Busca títulos que contengan «Seminario». |
| enviar_a_remarkable | Envía este resumen como un PDF titulado «Seminario». |
| leer_anotaciones | Lee la página 1 de «Seminario» y señala las frases dudosas. |
| guardar_revision | Guarda el texto completo revisado como «Seminario v2». |

El cliente interpreta la imagen de trazos. El servidor no incorpora un motor de OCR. La extracción del texto base está pensada para PDF sencillos de este generador. El dibujo usa un lienzo de 1404 × 1872 y puede recortarse en páginas expandidas. Se admite texto latino de hasta 30 000 caracteres y carga web de PDF de hasta 8 MB. Las revisiones son documentos nuevos y no conservan la maquetación original. Verifica los cambios antes de guardarlos.

## Licencias y seguridad

Código propio bajo MIT. Las dependencias se descargan por separado y mantienen sus licencias. Incluyen rmapi-js, pdf-lib y esbuild (MIT), pako (MIT y Zlib) y crc-32 (Apache-2.0). Consulta SECURITY.md antes de desplegar. No se distribuyen credenciales, documentos de usuario ni una instancia compartida.
