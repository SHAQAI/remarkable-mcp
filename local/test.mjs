import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { invoke } from "../worker/tools.js";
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
      assert.equal(tools.length, writes ? 5 : 3);
      assert.equal(tools.filter((x) => x.annotations.readOnlyHint).length, 3);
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
