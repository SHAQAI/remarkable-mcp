import assert from "node:assert/strict";
import app, { send, makePdf } from "./dist-test.mjs";
let req = (method, headers = {}) =>
  app.fetch(
    new Request("https://example.org/mcp", {
      method: "POST",
      headers,
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method,
        params: { name: "estado_remarkable" },
      }),
    }),
    {},
  );
assert.equal((await (await req("tools/list")).json()).result.tools.length, 5);
assert.equal((await req("tools/call")).status, 403);
let bytes = await makePdf("Prueba", "Envío a la nube. ¿Funciona? ".repeat(60));
assert.equal(new TextDecoder().decode(bytes.slice(0, 5)), "%PDF-");
let api = {
  raw: {
    getEntries: async () => ({ entries: [{ id: "a.metadata" }] }),
    getText: async () => JSON.stringify({ visibleName: "Prueba" }),
  },
  putPdf: async () => ({ id: "123" }),
  listRefs: async () => [{ id: "123" }],
};
assert.match(await send(api, "Prueba", bytes), /Ya existe/);
assert.match(await send(api, "Nuevo", bytes), /verificado/);
await assert.rejects(
  send({ ...api, listRefs: async () => [] }, "Nuevo", bytes),
);
console.log("Pruebas básicas OK");
import { readPage, original, parseNotes } from "./dist-test.mjs";
let rows = await original(bytes, 0);
assert(rows.some((x) => x.linea.includes("Envío")));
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
        { kind: "glyph", glyph: { text: "texto" } },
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
const doc = { ref: { id: "d" }, visibleName: "Prueba" };
let output = await readPage(mock, doc, 1);
assert.equal(JSON.parse(output[0].text).trazos, 1);
assert.deepEqual(JSON.parse(output[0].text).subrayados, ["texto"]);
assert(output[1].data.startsWith("iVBOR"));
await assert.rejects(readPage(mock, doc, 3), RangeError);
console.log("Pruebas de anotaciones OK");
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
      params: { name: "estado_remarkable" },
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
console.log("Pruebas de aislamiento OK");
