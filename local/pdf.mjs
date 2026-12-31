import { open, realpath } from "node:fs/promises";
import { basename, join, sep } from "node:path";

export class PdfError extends Error {}

export const MAX_PDF = 8000000;

export const pdfTool = {
  name: "send_pdf_file",
  description:
    "Upload an existing PDF from the configured folder to reMarkable exactly as it is, keeping its layout. Only when requested. Give the file name inside that folder, without a path.",
  inputSchema: {
    type: "object",
    properties: {
      title: { type: "string", maxLength: 110 },
      filename: { type: "string", maxLength: 200 },
    },
    required: ["title", "filename"],
    additionalProperties: false,
  },
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    openWorldHint: true,
  },
};

export function checkArgs(a) {
  if (
    !a ||
    typeof a !== "object" ||
    Object.keys(a).length !== 2 ||
    typeof a.title !== "string" ||
    !a.title.trim() ||
    a.title.length > 110 ||
    typeof a.filename !== "string" ||
    a.filename.length > 200
  )
    throw new PdfError("Invalid tool or arguments.");
}

// Reads one PDF from inside dir. Only plain file names are accepted, symlinks
// that leave the folder are rejected and the content must start with %PDF-.
export async function readPdf(dir, filename) {
  if (
    !filename.trim() ||
    filename !== basename(filename) ||
    !/\.pdf$/i.test(filename)
  )
    throw new PdfError("Use a .pdf file name from the configured folder, without a path.");
  const root = await realpath(dir);
  let real;
  try {
    real = await realpath(join(root, filename));
  } catch {
    throw new PdfError("File not found in the configured folder.");
  }
  if (!real.startsWith(root + sep))
    throw new PdfError("File not found in the configured folder.");
  const handle = await open(real, "r");
  try {
    const info = await handle.stat();
    if (!info.isFile() || info.size < 5 || info.size > MAX_PDF)
      throw new PdfError("The file must be a PDF of at most 8,000,000 bytes.");
    const data = new Uint8Array(await handle.readFile());
    if (new TextDecoder().decode(data.slice(0, 5)) !== "%PDF-")
      throw new PdfError("The file is not a PDF.");
    return data;
  } finally {
    await handle.close();
  }
}
