import pako from "pako";
const { deflate } = pako;
import CRC from "crc-32";
import { PDFDocument, decodePDFRawStream } from "pdf-lib";
const join = (...parts) => {
  let b = new Uint8Array(parts.reduce((n, x) => n + x.length, 0)),
    i = 0;
  for (const x of parts) {
    b.set(x, i);
    i += x.length;
  }
  return b;
};
const uint = (n) => new Uint8Array([n >>> 24, n >>> 16, n >>> 8, n]);
function chunk(name, data) {
  const b = join(new TextEncoder().encode(name), data);
  return join(uint(data.length), b, uint(CRC.buf(b)));
}
export function inkImage(lines, modern) {
  const w = 1404,
    h = 1872,
    row = w + 1,
    buf = new Uint8Array(row * h).fill(255);
  for (let i = 0; i < h; i++) buf[i * row] = 0;
  let count = 0;
  for (const line of lines) {
    const tool = line.tool ?? line.brushType,
      highlight = [5, 18].includes(tool),
      erase = tool === 6;
    const r = highlight ? 10 : erase ? 12 : 2;
    let prev;
    for (const pt of line.points) {
      const x = Math.round(pt.x + (modern ? w / 2 : 0)),
        y = Math.round(pt.y);
      if (!Number.isFinite(x + y)) {
        prev = null;
        continue;
      }
      const [a, b] = prev || [x, y];
      prev = [x, y];
      const steps = Math.max(1, Math.abs(a - x), Math.abs(y - b));
      if (steps > 4000) continue;
      if ((count += steps) > 2000000) throw Error("dense");
      for (let j = 1; j <= steps; j++) {
        const u = Math.round(a + ((x - a) * j) / steps),
          v = Math.round(b + ((y - b) * j) / steps);
        for (let dy = -r; dy <= r; dy++) {
          if (v + dy < 0 || v + dy >= h) continue;
          let dx = Math.floor(Math.sqrt(r * r - dy * dy)),
            i = (v + dy) * row + 1;
          for (let k = Math.max(0, u - dx); k <= Math.min(w - 1, u + dx); k++)
            buf[i + k] = erase
              ? 255
              : highlight
                ? Math.min(175, buf[i + k])
                : 20;
        }
      }
    }
  }
  const png = join(
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", join(uint(w), uint(h), new Uint8Array([8, 0, 0, 0, 0]))),
    chunk("IDAT", deflate(buf)),
    chunk("IEND", new Uint8Array()),
  );
  let bin = "";
  for (let i = 0; i < png.length; i += 16000)
    bin += String.fromCharCode(...png.subarray(i, i + 16000));
  return btoa(bin);
}
export async function original(data, index) {
  const pdf = await PDFDocument.load(data, { updateMetadata: false });
  if (index < 0 || index >= pdf.getPageCount()) return "";
  const page = pdf.getPage(index),
    streams = page.node.Contents();
  if (!streams) return "";
  let result = [];
  for (const s of streams.asArray?.() || [streams]) {
    const raw = pdf.context.lookup(s);
    const text = new TextDecoder().decode(decodePDFRawStream(raw).decode());
    if (!/Helvetica/.test(text)) continue;
    for (const m of text.matchAll(
      /([\d.]+) ([\d.]+) Tm\s*<([0-9a-fA-F]+)> Tj/g,
    )) {
      const line = new TextDecoder("windows-1252").decode(
        Uint8Array.from(m[3].match(/../g) || [], (v) => parseInt(v, 16)),
      );
      result.push({
        y: Math.round((1 - Number(m[2]) / page.getHeight()) * 1872),
        line: line,
      });
    }
  }
  return result;
}
export function parseNotes(page, marks) {
  const lines = [],
    highlights = new Set(
      (marks || [])
        .flat()
        .map((x) => x.text)
        .filter(Boolean),
    );
  function walk(layer) {
    if (layer.visible === false) return;
    for (const item of layer.items) {
      if (item.kind === "line") lines.push(item.line);
      if (item.kind === "glyph" && item.glyph.text)
        highlights.add(item.glyph.text);
      if (item.kind === "layer") walk(item.layer);
    }
  }
  if (page?.version === 6) page.layers().forEach(walk);
  else for (const l of page?.layers || []) lines.push(...l.lines);
  return { lines, highlights: [...highlights] };
}
export async function readPage(api, doc, n) {
  const { entries } = await api.raw.getEntries(doc.ref);
  const file = entries.find((x) => x.id.endsWith(".content"));
  if (!file) throw Error();
  const c = JSON.parse(await api.raw.getText(file));
  const pages =
    c.cPages?.pages?.filter((x) => x.deleted === undefined) ??
    (c.pages || []).map((id, i) => ({
      id,
      redir: { value: c.redirectionPageMap?.[i] ?? i },
    }));
  const total = pages.length || c.pageCount || 1;
  if (!Number.isInteger(n) || n < 1 || n > total) throw new RangeError();
  const id = pages[n - 1]?.id;
  const rm = entries.find((e) => e.id === doc.ref.id + "/" + id + ".rm"),
    hl = entries.find(
      (e) => e.id === doc.ref.id + ".highlights/" + id + ".json",
    );
  const page = rm ? await api.raw.getRm(rm) : null;
  const { lines, highlights } = parseNotes(
    page,
    hl ? await api.raw.getHighlights(hl) : [],
  );
  const content = [],
    meta = {
      title: doc.visibleName,
      page: n,
      total,
      strokes: lines.length,
      highlights: highlights,
    };
  const pdf = entries.find((x) => x.id.endsWith(".pdf"));
  if (pdf && pdf.size <= 8000000) {
    try {
      const rows = await original(
        await api.getPdf(doc.ref),
        pages[n - 1]?.redir?.value ?? n - 1,
      );
      if (rows.length) meta.pdfLines = rows;
    } catch {}
  }
  if (pdf && !meta.pdfLines)
    meta.warning =
      "Source text unavailable. Ask for the original PDF to interpret changes in context.";
  if (lines.length)
    content.push({
      type: "image",
      mimeType: "image/png",
      data: inkImage(lines, page.version === 6),
    });
  content.unshift({ type: "text", text: JSON.stringify(meta) });
  return content;
}
