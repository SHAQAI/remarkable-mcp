# MCP tools and data formats

[README](../README.md) · [Clients](clients.md) · [ChatGPT](chatgpt.md)

The local default exposes four read tools. Local write mode exposes six, and the private ChatGPT plugin exposes seven because it adds `send_pdf_file` for attached files. The [remote service](../README.md#remote-clients) at `/remote` offers the same seven tools as the plugin, or the four read tools when your personal key is read-only. Anonymous tool discovery can list seven tools but grants no access to documents. The names below are the server names before any client prefix. Arguments are required. The server rejects extra keys.

| Tool | Example arguments | Result |
| --- | --- | --- |
| `connection_status` | `{}` | Connection summary and number of library entries. |
| `search_documents` | `{"query":"review"}` | Up to 20 matching titles, one per line. A query may be empty or up to 100 characters. |
| `list_documents` | `{"folder":"Projects/2026","page":1}` | The documents and folders directly inside one folder, 25 per page, folders first, each with its last modified date. Use `/` for the top level. Folder names are matched without regard to case. |
| `read_annotations` | `{"title":"Design review","page":1}` | Page metadata in a text block and a PNG image block if ink exists. |
| `send_to_remarkable` | `{"title":"Design review","text":"Review the prototype."}` | Upload a newly typeset PDF. |
| `save_revision` | `{"original":"Design review","title":"Design review revised","text":"Review the updated prototype."}` | Check that the source exists, then upload the full replacement text under another title. |

## Reading a page

Title search is case-insensitive. Reading and revising require one exact, case-insensitive title. Rename ambiguous documents in the official app. Page numbers start at 1. A typical decoded text block looks like this:

```json
{
  "title": "Design review",
  "page": 1,
  "total": 2,
  "strokes": 17,
  "highlights": ["prototype"],
  "pdfLines": [{"y": 260, "line": "Review the prototype."}]
}
```

The optional PDF lines are approximate positions from simple Helvetica content streams in PDFs up to 8 MB. Missing source text can produce a warning. A separate grayscale PNG represents handwriting on white, without the underlying PDF. Long pages can be clipped. The client interprets the image. No external OCR provider is called.

## Writing a document

Use at most 110 characters for a new title and 30,000 for the full body. The body is rendered as Markdown with standard PDF fonts: headings (`#` to `######`), `**bold**`, `*italic*`, `***both***`, `inline code`, fenced code blocks, bullet and numbered lists with indentation, block quotes, tables, horizontal rules and links (shown as text followed by the URL). Plain text still works, and each line keeps its own line break. Common Western European characters are supported, a few symbols such as arrows are replaced with ASCII, and anything else, including emoji, becomes `?`. Images are not fetched. No URL fetching, attachment upload or filesystem access is exposed as an MCP tool. The separate private web form accepts existing PDFs up to 8,000,000 bytes.

Existing titles trigger a duplicate message. The check is best effort, so avoid simultaneous writes to the same title. After upload, the server looks for the returned document ID in a refreshed cloud index. It does not verify physical tablet sync. On an uncertain result, search before resending. A revision creates a new file from the text argument. It does not patch the source or copy its ink.

## Uploading an existing PDF

`send_to_remarkable` builds a new PDF from text, so it cannot keep the layout of a document you already have. To upload a finished PDF exactly as it is, use one of these two routes.

**Local server.** Start the server with `--allow-writes --pdf-dir <folder>`, for example `node local/server.mjs serve --allow-writes --pdf-dir ~/remarkable-outbox`. This adds a sixth tool, `send_pdf_file`, with the arguments `{"title":"Timeline 2","filename":"timeline2.pdf"}`. The server reads only a `.pdf` file that sits directly in that folder, so names with a path and symbolic links that leave the folder are rejected. The file must start with `%PDF-` and be at most 8,000,000 bytes. The duplicate title check and the upload verification are the same as for the other write tools. Without `--pdf-dir` the tool does not exist, and the option requires `--allow-writes`.

**Private ChatGPT plugin.** Attach the PDF in the chat and ask to send it, for example "Send the attached PDF to reMarkable as Timeline 2". The `send_pdf_file` tool declares its `file` argument in `openai/fileParams`, so ChatGPT passes a temporary download link with the arguments `{"title":"Timeline 2","file":{"download_url":"https://...","file_id":"file_..."}}`. The server downloads only over HTTPS, rejects local and IP addresses, stops after 8,000,000 bytes and checks the `%PDF-` header before uploading the file unchanged. Republish your Site after updating so ChatGPT sees the new tool.

**Other remote clients.** The `/remote` endpoint offers the same `send_pdf_file` tool, so clients that pass attached files through `openai/fileParams` can use it with a key that allows writes. Clients that cannot attach files should use **Upload a PDF up to 8 MB** on the setup page, which uploads the file unchanged. Afterward, ask the assistant to run `search_documents` with the title to confirm it arrived.

## Preview tool names

Release 1.0.0 uses English MCP tool names and arguments. Refresh tool discovery and update prompts or scripts. Keep your existing private project ID, binding and encryption secret if upgrading a hosted preview. Local pairing is separate.

| Preview | 1.0.0 |
| --- | --- |
| estado_remarkable | connection_status |
| buscar_documentos(consulta) | search_documents(query) |
| leer_anotaciones(titulo, pagina) | read_annotations(title, page) |
| enviar_a_remarkable(titulo, texto) | send_to_remarkable(title, text) |
| guardar_revision(original, titulo, texto) | save_revision(original, title, text) |

Page fields also changed from `titulo, pagina, trazos, subrayados, lineas_pdf, linea, aviso` to `title, page, strokes, highlights, pdfLines, line, warning`. The field `total` is unchanged.
