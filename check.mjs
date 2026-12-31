import assert from "node:assert/strict";
import app, { send, makePdf, checkFileArgs, fetchPdf, FileError } from "./dist-test.mjs";
let req = (method, headers = {}) =>
  app.fetch(
    new Request("https://example.org/mcp", {
      method: "POST",
      headers,
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method,
        params: { name: "connection_status" },
      }),
    }),
    {},
  );
assert.equal((await (await req("tools/list")).json()).result.tools.length, 7);
assert.equal((await req("tools/call")).status, 403);
let bytes = await makePdf("Sample", "Cloud upload. Does it work? ".repeat(60));
assert.equal(new TextDecoder().decode(bytes.slice(0, 5)), "%PDF-");
{
  const { PDFDocument } = await import("pdf-lib");
  const md = [
    "# Title",
    "Some **bold**, *italic*, ***both*** and `code` with [a link](https://example.org).",
    "- item",
    "  - nested",
    "1. first",
    "> quote",
    "---",
    "```",
    "x".repeat(200),
    "```",
    "| a | b |",
    "| - | - |",
    "| 1 | 2 |",
    "Emoji \u{1F600} arrow \u2192 unknown \u4e2d ".repeat(3),
    "word".repeat(120),
    ...Array.from({ length: 80 }, (_, n) => "- line " + n),
  ].join("\n");
  const out = await makePdf("Markdown", md);
  const parsed = await PDFDocument.load(out);
  assert.ok(parsed.getPageCount() > 1);
  assert.equal((await PDFDocument.load(await makePdf("Empty", ""))).getPageCount(), 1);
}
let api = {
  raw: {
    getEntries: async () => ({ entries: [{ id: "a.metadata" }] }),
    getText: async () => JSON.stringify({ visibleName: "Sample" }),
  },
  putPdf: async () => ({ id: "123" }),
  listRefs: async () => [{ id: "123" }],
};
assert.match(await send(api, "Sample", bytes), /Title already exists/);
assert.match(await send(api, "New", bytes), /verified/);
await assert.rejects(send({ ...api, listRefs: async () => [] }, "New", bytes));
console.log("Basic checks passed");
import { readPage, original, parseNotes } from "./dist-test.mjs";
let rows = await original(bytes, 0);
assert(rows.some((x) => x.line.includes("Cloud")));
const stroke = {
  tool: 2,
  points: [
    { x: -23, y: 40 },
    { x: 20, y: 90 },
  ],
};
let page = {
  version: 6,
  layers: () => [
    {
      items: [
        { kind: "line", line: stroke },
        { kind: "glyph", glyph: { text: "text" } },
      ],
    },
    { visible: false, items: [{ kind: "line", line: stroke }] },
  ],
};
assert.equal(
  parseNotes({ version: 5, layers: [{ lines: [stroke] }] }, []).lines.length,
  1,
);
let mock = {
  getPdf: async () => bytes,
  raw: {
    getEntries: async () => ({
      entries: [
        { id: "d.content" },
        { id: "d.pdf", size: bytes.length },
        { id: "d/p.rm" },
      ],
    }),
    getText: async () => JSON.stringify({ cPages: { pages: [{ id: "p" }] } }),
    getRm: async () => page,
  },
};
const doc = { ref: { id: "d" }, visibleName: "Sample" };
let output = await readPage(mock, doc, 1);
assert.equal(JSON.parse(output[0].text).strokes, 1);
assert.deepEqual(JSON.parse(output[0].text).highlights, ["text"]);
assert(output[1].data.startsWith("iVBOR"));
await assert.rejects(readPage(mock, doc, 3), RangeError);
console.log("Annotation checks passed");
const identity = { "oai-authenticated-user-id": "synthetic-test-user" };
const db = {
  prepare() {
    return {
      run: async () => {},
      bind() {
        return this;
      },
      first: async () => null,
    };
  },
};
const preflight = await app.fetch(
  new Request("https://example.org/pair", {
    method: "POST",
    headers: {
      ...identity,
      origin: "https://other.invalid",
      "x-remarkable": "1",
    },
    body: "{}",
  }),
  {},
);
assert.equal(preflight.status, 403);
const unlinked = await app.fetch(
  new Request("https://example.org/mcp", {
    method: "POST",
    headers: identity,
    body: JSON.stringify({
      id: 3,
      jsonrpc: "2.0",
      method: "tools/call",
      params: { name: "connection_status" },
    }),
  }),
  {
    DB: db,
    REMARKABLE_KEY: Buffer.from(
      crypto.getRandomValues(new Uint8Array(32)),
    ).toString("base64"),
  },
);
assert.match((await unlinked.json()).result.content[0].text, /example.org/);
console.log("Isolation checks passed");
{
  const listed = (await (await req("tools/list")).json()).result.tools;
  const t = listed.find((x) => x.name === "send_pdf_file");
  assert.deepEqual(t._meta["openai/fileParams"], ["file"]);
  assert.deepEqual(t.inputSchema.$defs.OpenAIFile.required, ["download_url", "file_id"]);
  const file = (download_url, extra = {}) => ({
    title: "Timeline 2",
    file: { download_url, file_id: "file_1", ...extra },
  });
  const url = checkFileArgs(file("https://files.example.org/a?sig=1"));
  assert.equal(url.hostname, "files.example.org");
  for (const bad of [
    file("http://files.example.org/a"),
    file("https://127.0.0.1/a"),
    file("https://localhost/a"),
    file("https://[::1]/a"),
    file("https://user:pw@files.example.org/a"),
    file("https://files.example.org/a", { mime_type: "image/png" }),
    file("not a url"),
    { title: "x" },
    { ...file("https://files.example.org/a"), extra: 1 },
  ])
    assert.throws(() => checkFileArgs(bad), FileError);
  const respond = (body, init = {}) => async () =>
    new Response(body, { status: 200, ...init });
  const pdf = await fetchPdf(url, respond("%PDF-1.4 sample"));
  assert.equal(new TextDecoder().decode(pdf.slice(0, 5)), "%PDF-");
  await assert.rejects(fetchPdf(url, respond("<html>")), FileError);
  await assert.rejects(fetchPdf(url, respond("x", { status: 403 })), FileError);
  await assert.rejects(
    fetchPdf(url, respond(new Uint8Array(8000001).fill(37))),
    FileError,
  );
  await assert.rejects(
    fetchPdf(url, async () => {
      throw new Error("network");
    }),
    FileError,
  );
}
console.log("File upload checks passed");
const init = await app.fetch(new Request("https://example.org/mcp", {
  method: "POST",
  body: JSON.stringify({
    jsonrpc: "2.0", id: 4, method: "initialize",
    params: { protocolVersion: "2025-06-18" }
  })
}), {});
assert.equal((await init.json()).result.serverInfo.version, "1.3.0");
