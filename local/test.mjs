import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile, symlink } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { invoke } from "../worker/tools.js";
import { readPdf, PdfError } from "./pdf.mjs";
const home = await mkdtemp(join(tmpdir(), "remarkable-test-"));
try {
  for (const writes of [false, true]) {
    const c = new Client({ name: "test", version: "1.0.0" });
    try {
      await c.connect(
        new StdioClientTransport({
          command: process.execPath,
          args: [
            "local/server.mjs",
            "serve",
            ...(writes ? ["--allow-writes"] : []),
          ],
          env: { HOME: home, USERPROFILE: home },
        }),
      );
      assert.equal(c.getServerVersion().version, "1.1.0");
      const { tools } = await c.listTools();
      assert.equal(tools.length, writes ? 6 : 4);
      assert.equal(tools.filter((x) => x.annotations.readOnlyHint).length, 4);
      const call = (name) => c.callTool({ name, arguments: {} });
      assert.match(
        (await call("connection_status")).content[0].text,
        /npm run pair/,
      );
      if (!writes)
        assert.match((await call("save_revision")).content[0].text, /disabled/);
    } finally {
      await c.close();
    }
  }
  const folder = await mkdtemp(join(tmpdir(), "remarkable-pdf-"));
  const c = new Client({ name: "test", version: "1.1.0" });
  try {
    await writeFile(join(folder, "ok.pdf"), "%PDF-1.4\nbody");
    await writeFile(join(folder, "fake.pdf"), "not a pdf at all");
    await writeFile(join(folder, "notes.txt"), "%PDF-1.4");
    await writeFile(join(home, "outside.pdf"), "%PDF-1.4\nsecret");
    await symlink(join(home, "outside.pdf"), join(folder, "link.pdf"));
    assert.deepEqual([...(await readPdf(folder, "ok.pdf"))].slice(0, 5), [37, 80, 68, 70, 45]);
    for (const bad of ["fake.pdf", "notes.txt", "link.pdf", "missing.pdf", "../outside.pdf", "sub/ok.pdf", " "])
      await assert.rejects(readPdf(folder, bad), PdfError);
    await c.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: ["local/server.mjs", "serve", "--allow-writes", "--pdf-dir", folder],
        env: { HOME: home, USERPROFILE: home },
      }),
    );
    const { tools } = await c.listTools();
    assert.equal(tools.length, 7);
    assert.ok(tools.some((x) => x.name === "send_pdf_file"));
    const out = await c.callTool({
      name: "send_pdf_file",
      arguments: { title: "T", filename: "../outside.pdf" },
    });
    assert.equal(out.isError, true);
    assert.match(out.content[0].text, /without a path/);
  } finally {
    await c.close();
    await rm(folder, { recursive: true, force: true });
  }
} finally {
  await rm(home, { recursive: true, force: true });
}
assert.equal(
  (await invoke({}, "read_annotations", { title: "Example", page: 0 })).isError,
  true,
);
assert.equal(
  (await invoke({}, "search_documents", { query: "x", unexpected: true }))
    .isError,
  true,
);
assert.match(
  (await invoke({ listRefs: async () => [] }, "connection_status")).content[0]
    .text,
  /verified/,
);
console.log("MCP stdio and validation checks passed");
const meta = {
  a: { visibleName: "Projects", parent: "", type: "CollectionType" },
  b: { visibleName: "2026", parent: "a", type: "CollectionType" },
  c: { visibleName: "Timeline 2", parent: "b", type: "DocumentType", lastModified: "1798675200000" },
  d: { visibleName: "Loose note", parent: "", type: "DocumentType" },
  e: { visibleName: "Deleted", parent: "trash", type: "DocumentType" },
};
const tree = {
  listRefs: async () => Object.keys(meta).map((id) => ({ id })),
  raw: {
    getEntries: async (ref) => ({ entries: [{ id: ref.id + ".metadata", ref }] }),
    getText: async (entry) => JSON.stringify(meta[entry.ref.id]),
  },
};
const list = async (folder, page = 1) =>
  invoke(tree, "list_documents", { folder, page });
let top = (await list("/")).content[0].text;
assert.match(top, /^2 items\. Page 1 of 1\.\n\[folder\] Projects\nLoose note$/);
assert.match((await list("projects/2026")).content[0].text, /^1 item\. .*\nTimeline 2 \(2026-12-31\)$/s);
assert.equal((await list("Missing")).isError, true);
assert.equal((await list("/", 2)).isError, true);
assert.doesNotMatch(top, /Deleted/);
assert.equal((await invoke(tree, "list_documents", { folder: "/", page: 0 })).isError, true);
console.log("Listing checks passed");
const library = {
  listRefs: async () => [{ id: "test" }],
  raw: {
    getEntries: async () => ({ entries: [{ id: "test.metadata" }] }),
    getText: async () => JSON.stringify({ visibleName: "Draft" }),
  },
  putPdf: async (title, bytes) => {
    assert.match(title, /Draft/);
    assert(bytes.length > 100);
    return { id: "test" };
  },
};
assert.match(
  (await invoke(library, "search_documents", { query: "dr" })).content[0].text,
  /Draft/,
);
assert.match(
  (
    await invoke(library, "save_revision", {
      original: "Draft",
      title: "Draft revised",
      text: "Approved.",
    })
  ).content[0].text,
  /verified/,
);
assert.match(
  (
    await invoke(library, "send_to_remarkable", {
      title: "Draft",
      text: "Test",
    })
  ).content[0].text,
  /already exists/,
);
