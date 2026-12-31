import assert from "node:assert/strict";
import app, { send, makePdf, checkFileArgs, fetchPdf, FileError, createKey } from "./dist-test.mjs";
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
  // In-memory D1 stand-in for the two tables the Worker uses.
  const links = new Map(),
    keys = new Map();
  const DB = {
    prepare(sql) {
      let args = [];
      return {
        bind(...v) {
          args = v;
          return this;
        },
        async run() {
          if (sql.startsWith("INSERT OR REPLACE INTO links")) links.set(args[0], args[1]);
          else if (sql.startsWith("DELETE FROM links")) links.delete(args[0]);
          else if (sql.startsWith("DELETE FROM remote_keys")) {
            for (const [d, r] of keys) if (r.uid === args[0]) keys.delete(d);
          } else if (sql.startsWith("INSERT INTO remote_keys"))
            keys.set(args[0], { uid: args[1], writes: args[2], created: args[3] });
        },
        async first() {
          if (sql.startsWith("SELECT credential FROM links"))
            return links.has(args[0]) ? { credential: links.get(args[0]) } : null;
          if (sql.includes("FROM remote_keys WHERE digest=?")) return keys.get(args[0]) ?? null;
          if (sql.includes("FROM remote_keys WHERE uid=?"))
            return [...keys.values()].find((r) => r.uid === args[0]) ?? null;
          return null;
        },
      };
    },
  };
  const env = {
    DB,
    REMARKABLE_KEY: Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64"),
  };
  const page = (path, body, user = "user-a") =>
    app.fetch(
      new Request("https://example.org/" + path, {
        method: "POST",
        headers: {
          "oai-authenticated-user-id": user,
          origin: "https://example.org",
          "x-remarkable": "1",
        },
        body: JSON.stringify(body),
      }),
      env,
    );
  const remote = (method, params = {}, headers = {}, url = "https://example.org/remote") =>
    app.fetch(
      new Request(url, {
        method: "POST",
        headers,
        body: JSON.stringify({ jsonrpc: "2.0", id: 9, method, params }),
      }),
      env,
    );
  // A key needs a paired account.
  assert.match((await (await page("key", { writes: false })).json()).text, /Pair your account/);
  // Store a credential directly, the way a successful pairing would.
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey("raw", Buffer.from(env.REMARKABLE_KEY, "base64"), "AES-GCM", false, ["encrypt"]);
  const seal = async (uid, text) => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode(uid) }, k, enc.encode(text));
    return Buffer.from(iv).toString("base64") + "." + Buffer.from(data).toString("base64");
  };
  links.set("user-a", await seal("user-a", "device-a"));
  assert.match((await (await page("key", { writes: "yes" })).json()).text, /permissions/);
  const ro = await (await page("key", { writes: false })).json();
  assert.match(ro.key, /^rm1_[A-Za-z0-9_-]{43}$/);
  assert.equal(ro.writes, false);
  assert.equal(keys.size, 1);
  assert.ok(![...keys.keys()].includes(ro.key));
  const bearer = (key) => ({ authorization: "Bearer " + key });
  // Discovery is public, but a read-only key only sees read tools.
  assert.equal((await (await remote("tools/list")).json()).result.tools.length, 7);
  assert.equal((await (await remote("tools/list", {}, bearer(ro.key))).json()).result.tools.length, 4);
  // Calls need a valid key, and identity headers are ignored.
  assert.equal((await remote("tools/call", { name: "connection_status" })).status, 401);
  assert.equal(
    (await remote("tools/call", { name: "connection_status" }, { "oai-authenticated-user-id": "user-a" })).status,
    401,
  );
  assert.equal(
    (await remote("tools/call", { name: "connection_status" }, {}, "https://example.org/remote?key=" + ro.key)).status,
    401,
  );
  assert.equal((await remote("tools/call", { name: "connection_status" }, bearer("rm1_" + "a".repeat(43)))).status, 401);
  // A read-only key cannot write.
  const denied = await (
    await remote("tools/call", { name: "send_to_remarkable", arguments: { title: "x", text: "y" } }, { "x-remarkable-key": ro.key })
  ).json();
  assert.equal(denied.result.isError, true);
  assert.match(denied.result.content[0].text, /read-only/);
  // Replacing the key revokes the previous one.
  const rw = await (await page("key", { writes: true })).json();
  assert.equal(keys.size, 1);
  assert.equal((await remote("tools/call", { name: "connection_status" }, bearer(ro.key))).status, 401);
  assert.equal((await (await remote("tools/list", {}, bearer(rw.key))).json()).result.tools.length, 7);
  // The key maps to its own account. Without a credential it asks to pair.
  links.delete("user-a");
  const unpaired = await (await remote("tools/call", { name: "connection_status" }, bearer(rw.key))).json();
  assert.match(unpaired.result.content[0].text, /Pair your account/);
  // Keys expire after 90 days.
  for (const r of keys.values()) r.created = Date.now() - 91 * 86400000;
  assert.equal((await remote("tools/call", { name: "connection_status" }, bearer(rw.key))).status, 401);
  // Disconnecting removes the key.
  links.set("user-a", await seal("user-a", "device-a"));
  for (const r of keys.values()) r.created = Date.now();
  await page("disconnect", {});
  assert.equal(keys.size, 0);

  // Standalone mode: the key is the identity and identity headers are ignored.
  const solo = { ...env, STANDALONE: "1" };
  const home = await app.fetch(new Request("https://example.org/"), solo);
  assert.match(await home.text(), /<html data-standalone="1"/);
  const post = (path, body, headers = {}) =>
    app.fetch(
      new Request("https://example.org/" + path, {
        method: "POST",
        headers: { origin: "https://example.org", "x-remarkable": "1", ...headers },
        body: JSON.stringify(body),
      }),
      solo,
    );
  const mcp = (method, params = {}, headers = {}) =>
    post("mcp", { jsonrpc: "2.0", id: 5, method, params }, headers);
  assert.equal((await (await mcp("tools/list")).json()).result.tools.length, 7);
  links.set("user-a", await seal("user-a", "device-a"));
  assert.equal(
    (await mcp("tools/call", { name: "connection_status" }, { "oai-authenticated-user-id": "user-a" })).status,
    401,
  );
  for (const path of ["key", "status", "disconnect", "upload"])
    assert.equal((await post(path, { writes: true }, { "oai-authenticated-user-id": "user-a" })).status, 403);
  // Pairing needs a valid code before any network call, and a cross-site form is rejected.
  assert.match((await (await post("pair", { code: "bad" })).json()).text, /eight-character/);
  assert.equal(
    (await post("pair", { code: "abcd1234" }, { origin: "https://other.invalid" })).status,
    403,
  );
  links.set("acct_test", await seal("acct_test", "device-b"));
  const first = await createKey(solo, "acct_test", false);
  const auth = { authorization: "Bearer " + first.key };
  assert.equal((await (await mcp("tools/list", {}, auth)).json()).result.tools.length, 4);
  const blocked = await (await post("upload", { title: "x", pdf: "JVBERi0=" }, auth)).json();
  assert.match(blocked.text, /read-only/);
  const second = await (await post("key", { writes: true }, auth)).json();
  assert.match(second.key, /^rm1_/);
  assert.equal((await mcp("tools/call", { name: "connection_status" }, auth)).status, 401);
  const auth2 = { authorization: "Bearer " + second.key };
  assert.equal((await (await mcp("tools/list", {}, auth2)).json()).result.tools.length, 7);
  await post("disconnect", {}, auth2);
  assert.equal(keys.size, 0);
  assert.equal(links.has("acct_test"), false);
}
console.log("Remote key checks passed");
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
assert.equal((await init.json()).result.serverInfo.version, "1.4.0");
