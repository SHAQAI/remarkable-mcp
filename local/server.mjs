import manifest from "../package.json" with { type: "json" };
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { register, remarkable } from "rmapi-js";
import { homedir } from "node:os";
import { join } from "node:path";
import { mkdir, readFile, writeFile, rm, stat } from "node:fs/promises";
import { tools, invoke, send } from "../worker/tools.js";
import { pdfTool, checkArgs, readPdf, PdfError } from "./pdf.mjs";

const dir = join(homedir(), ".remarkable-mcp");
const file = join(dir, "device");
const [mode = "serve", ...args] = process.argv.slice(2);
const fail = (text) => ({ content: [{ type: "text", text }], isError: true });
async function pair() {
  if (!process.stdin.isTTY)
    throw Error("Use an interactive terminal for pairing.");
  try {
    await stat(file);
    throw Error("Already paired. Use npm run unpair before changing accounts.");
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
  console.error(
    "Open https://my.remarkable.com/device/browser/connect and sign in.\nEnter the eight-character code here (hidden), then press Enter.",
  );
  const code = await new Promise((resolve) => {
    let value = "";
    const input = process.stdin;
    function finish(result) {
      input.off("data", onData);
      input.setRawMode(false);
      input.pause();
      resolve(result);
    }
    function onData(data) {
      for (const ch of data.toString()) {
        if (ch === "\r" || ch === "\n") return finish(value);
        if (ch === "\x03" || ch === "\x04") return finish("");
        if (ch === "\x7f" || ch === "\b") value = value.slice(0, -1);
        else value += ch;
      }
    }
    input.setRawMode(true);
    input.on("data", onData);
  });
  if (!/^[a-zA-Z0-9]{8}$/.test(code))
    throw Error("Expected eight letters or digits.");
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const device = await register(code).catch(() => {
    throw Error("Pairing failed. Check the network and generate a fresh code.");
  });
  await writeFile(file, device, { mode: 0o600, flag: "wx" });
  console.error(
    "Paired. Use connection_status in your client to verify access.",
  );
}
function options() {
  const out = { writes: false, pdfDir: null };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--allow-writes") out.writes = true;
    else if (args[i] === "--pdf-dir" && args[i + 1] && !out.pdfDir)
      out.pdfDir = args[++i];
    else return null;
  }
  return out.pdfDir && !out.writes ? null : out;
}
async function serve() {
  const { writes: allowWrites, pdfDir } = options();
  const visible = tools.filter(
    (t) => allowWrites || t.annotations.readOnlyHint,
  );
  if (pdfDir) visible.push(pdfTool);
  const server = new Server(
    { name: "remarkable", version: manifest.version },
    { capabilities: { tools: {} } },
  );
  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: visible,
  }));
  let api,
    until = 0;
  server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
    if (!visible.some((t) => t.name === params.name))
      return fail("Unknown or disabled tool. Writes require --allow-writes.");
    let data;
    if (params.name === "send_pdf_file") {
      try {
        checkArgs(params.arguments);
        data = await readPdf(pdfDir, params.arguments.filename);
      } catch (e) {
        return fail(
          e instanceof PdfError ? e.message : "Unable to read the PDF file.",
        );
      }
    }
    try {
      const device = await readFile(file, "utf8");
      if (!api || api.device !== device || Date.now() > until) {
        api = { device, client: await remarkable(device) };
        until = Date.now() + 600000;
      }
      // Re-read the root so edits made on the tablet appear in this session.
      await api.client.listRefs(true);
      if (data)
        try {
          return {
            content: [
              {
                type: "text",
                text: await send(
                  api.client,
                  params.arguments.title.trim(),
                  data,
                ),
              },
            ],
          };
        } catch {
          return fail("Failed during upload. Check the library before retrying.");
        }
      return await invoke(api.client, params.name, params.arguments);
    } catch (e) {
      api = null;
      return fail(
        e.code === "ENOENT"
          ? "Run npm run pair in the project directory first."
          : "Unable to connect. Check pairing and cloud access.",
      );
    }
  });
  await server.connect(new StdioServerTransport());
}
try {
  if (mode === "pair" && !args.length) await pair();
  else if (mode === "unpair" && !args.length) {
    await rm(file, { force: true });
    console.error(
      "Local credential removed. Revoke the device in your reMarkable account.",
    );
  } else if (mode === "serve" && options()) await serve();
  else
    throw Error(
      "Usage: node local/server.mjs [pair | unpair | serve [--allow-writes [--pdf-dir <folder>]]]",
    );
} catch (e) {
  console.error(e.code ? "Local operation failed: " + e.code : e.message);
  process.exitCode = 1;
}
