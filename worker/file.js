// Upload of a PDF attached in ChatGPT. ChatGPT fills the file argument with a
// temporary download URL because the tool lists it in openai/fileParams.
export const MAX_PDF = 8000000;

export class FileError extends Error {}

export const remotePdfTool = {
  name: "send_pdf_file",
  description:
    "Upload a PDF the user attached in this chat to reMarkable exactly as it is, keeping its layout. Only when requested. Pass the attached file in file and a new title.",
  inputSchema: {
    type: "object",
    $defs: {
      OpenAIFile: {
        type: "object",
        properties: {
          download_url: { type: "string" },
          file_id: { type: "string" },
          mime_type: { type: "string" },
          file_name: { type: "string" },
        },
        required: ["download_url", "file_id"],
        additionalProperties: false,
      },
    },
    properties: {
      title: { type: "string", maxLength: 110 },
      file: { $ref: "#/$defs/OpenAIFile" },
    },
    required: ["title", "file"],
    additionalProperties: false,
  },
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    openWorldHint: true,
  },
  _meta: { "openai/fileParams": ["file"] },
};

const PRIVATE =
  /^(localhost|.*\.localhost|.*\.local|.*\.internal|\[.*\]|\d+\.\d+\.\d+\.\d+|\d+)$/i;

export function checkFileArgs(a) {
  const f = a?.file;
  if (
    !a ||
    typeof a !== "object" ||
    Object.keys(a).length !== 2 ||
    typeof a.title !== "string" ||
    !a.title.trim() ||
    a.title.length > 110 ||
    !f ||
    typeof f !== "object" ||
    typeof f.download_url !== "string" ||
    typeof f.file_id !== "string"
  )
    throw new FileError("Attach a PDF in the chat and give it a title.");
  let url;
  try {
    url = new URL(f.download_url);
  } catch {
    throw new FileError("The attached file has no valid download link.");
  }
  if (url.protocol !== "https:" || url.username || url.password || PRIVATE.test(url.hostname))
    throw new FileError("The attached file has no valid download link.");
  if (f.mime_type && f.mime_type !== "application/pdf")
    throw new FileError("The attached file is not a PDF.");
  return url;
}

// Downloads at most MAX_PDF bytes and checks the PDF header. No cookies or
// credentials are sent, and redirects must stay on HTTPS.
export async function fetchPdf(url, fetcher = fetch) {
  let res;
  try {
    res = await fetcher(url.href, {
      redirect: "follow",
      credentials: "omit",
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new FileError("The attached file could not be downloaded.");
  }
  if (!res.ok || (res.url && !res.url.startsWith("https://")))
    throw new FileError("The attached file could not be downloaded.");
  if (Number(res.headers.get("content-length")) > MAX_PDF)
    throw new FileError("The PDF must be at most 8,000,000 bytes.");
  const reader = res.body.getReader(),
    parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_PDF) {
      await reader.cancel();
      throw new FileError("The PDF must be at most 8,000,000 bytes.");
    }
    parts.push(value);
  }
  const data = new Uint8Array(size);
  let at = 0;
  for (const p of parts) (data.set(p, at), (at += p.length));
  if (new TextDecoder().decode(data.slice(0, 5)) !== "%PDF-")
    throw new FileError("The attached file is not a PDF.");
  return data;
}
