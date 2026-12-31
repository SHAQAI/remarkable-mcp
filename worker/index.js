import manifest from "../package.json" with { type: "json" };
import { tools, invoke, send } from "./tools.js";
export {
  makePdf,
  send,
  readPage,
  original,
  inkImage,
  parseNotes,
} from "./tools.js";
import { register, auth, session } from "rmapi-js";
import html from "./index.html";
import { remotePdfTool, checkFileArgs, fetchPdf, FileError } from "./file.js";
import { keyFrom, findKey, createKey, keyInfo, deleteKeys } from "./keys.js";
export { checkFileArgs, fetchPdf, FileError } from "./file.js";
export { createKey } from "./keys.js";
const listed = [...tools, remotePdfTool];
const enc = new TextEncoder(),
  bytes = (s) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0)),
  b64 = (a) => btoa(String.fromCharCode(...new Uint8Array(a)));
async function storage(env, id) {
  const db = env.DB;
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS links (id TEXT PRIMARY KEY, credential TEXT NOT NULL)",
    )
    .run();
  const key = await crypto.subtle.importKey(
    "raw",
    bytes(env.REMARKABLE_KEY),
    "AES-GCM",
    false,
    ["encrypt", "decrypt"],
  );
  const opts = (iv) => ({
    name: "AES-GCM",
    iv,
    additionalData: enc.encode(id),
  });
  return {
    async get() {
      let row = await db
        .prepare("SELECT credential FROM links WHERE id=?")
        .bind(id)
        .first();
      if (!row) return null;
      let [iv, data] = row.credential.split(".").map(bytes);
      return new TextDecoder().decode(
        await crypto.subtle.decrypt(opts(iv), key, data),
      );
    },
    async save(token) {
      let iv = crypto.getRandomValues(new Uint8Array(12));
      let val =
        b64(iv) +
        "." +
        b64(await crypto.subtle.encrypt(opts(iv), key, enc.encode(token)));
      await db
        .prepare("INSERT OR REPLACE INTO links VALUES (?,?)")
        .bind(id, val)
        .run();
    },
    async clear() {
      await db.prepare("DELETE FROM links WHERE id=?").bind(id).run();
    },
  };
}
const json = (x) =>
  Response.json(x, { headers: { "Cache-Control": "no-store" } });
export default {
  async fetch(req, env) {
    const site = new URL(req.url).origin;
    // Standalone mode runs on a plain Workers host without ChatGPT sign-in.
    // There, the personal key is the only identity, so /mcp behaves like
    // /remote and identity headers are never read.
    const standalone = env.STANDALONE === "1",
      path = new URL(req.url).pathname,
      remote = path === "/remote" || (standalone && path === "/mcp");
    // The public /remote endpoint never trusts identity headers. It maps a
    // personal key to the account that created it instead.
    let uid =
        remote || standalone
          ? null
          : req.headers.get("oai-authenticated-user-id"),
      writes = true;
    if (path === "/" && req.method === "GET")
      return new Response(standalone ? html.replace("<html", '<html data-standalone="1"') : html, {
        headers: {
          "content-type": "text/html;charset=UTF-8",
          "Cache-Control": "no-store",
          "Referrer-Policy": "no-referrer",
        },
      });
    if (req.method !== "POST") return new Response("", { status: 405 });
    let body = await req.json().catch(() => ({})),
      rpc = path === "/mcp" || remote,
      reply = (result) => json({ jsonrpc: "2.0", id: body.id, result });
    if (remote || (standalone && path !== "/pair")) {
      const found = await findKey(env, keyFrom(req));
      if (found) ({ uid, writes } = found);
    } else if (standalone) uid = "acct_" + crypto.randomUUID();
    if (rpc && body.method === "server/discover")
      return reply({
        supportedVersions: ["2026-07-28"],
        capabilities: { tools: {} },
      });
    if (rpc && body.method === "initialize")
      return reply({
        protocolVersion: body.params.protocolVersion,
        serverInfo: { name: "remarkable", version: manifest.version },
        capabilities: { tools: {} },
      });
    if (rpc && body.method === "tools/list")
      return reply({
        tools: uid
          ? listed.filter((t) => writes || t.annotations.readOnlyHint)
          : listed,
      });
    if (rpc && body.method?.startsWith("notifications/"))
      return new Response(null, { status: 202 });
    if (remote && !uid)
      return Response.json(
        {
          jsonrpc: "2.0",
          id: body.id,
          error: { code: -32001, message: "Invalid or expired personal key." },
        },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    if (
      body.method === "tools/call" &&
      !writes &&
      !listed.find((t) => t.name === body.params?.name)?.annotations.readOnlyHint
    )
      return reply({
        content: [
          { type: "text", text: "This key is read-only. Create a key with write access on the setup page." },
        ],
        isError: true,
      });
    if (
      !uid ||
      (!rpc &&
        (req.headers.get("x-remarkable") !== "1" ||
          req.headers.get("origin") !== site))
    )
      return new Response("Access denied", { status: 403 });
    const answer = (text, isError = false, linked = false) =>
      rpc
        ? reply({ content: [{ type: "text", text }], isError })
        : json({ text, isError, linked });
    let stage = "storage";
    try {
      let store = await storage(env, uid);
      if (path === "/disconnect") {
        await store.clear();
        await deleteKeys(env, uid);
        return answer("Local connection removed.");
      }
      if (path === "/pair") {
        if (!/^[a-zA-Z0-9]{8}$/.test(body.code))
          return answer("Check the eight-character code.", true);
        stage = "pairing";
        const token = await register(body.code);
        await store.save(token);
        if (standalone) {
          const made = await createKey(env, uid, body.writes === true);
          return json({
            text: "Paired. Copy your personal key now, because it is shown only once.",
            isError: false,
            linked: true,
            ...made,
          });
        }
      }
      if (standalone && path === "/upload" && !writes)
        return answer("This key is read-only. Replace it with a key that allows writes.", true);
      let token = await store.get();
      if (!token) return answer("Pair your account at " + site);
      if (path === "/key") {
        if (typeof body.writes !== "boolean")
          return answer("Choose the permissions.", true);
        const made = await createKey(env, uid, body.writes);
        return json({
          text: "Personal key created. Copy it now, because it is shown only once.",
          isError: false,
          linked: true,
          ...made,
        });
      }
      stage = "reMarkable connection";
      const account = token.startsWith("{")
        ? JSON.parse(token)
        : { device: token };
      if (!account.session || Date.now() > account.until) {
        const jwt = await auth(account.device);
        account.session = jwt;
        account.until = Date.now() + 10 * 60 * 1000;
        await store.save(JSON.stringify(account));
      }
      const api = session(account.session);
      stage = "library query";
      const { name, arguments: a = {} } = body.params || {};
      if (path === "/upload") {
        stage = "PDF input";
        let pdf = bytes(body.pdf);
        if (
          pdf.length > 8000000 ||
          !body.title?.trim() ||
          !new TextDecoder().decode(pdf.slice(0, 5)).startsWith("%PDF-")
        )
          throw Error();
        stage = "upload";
        return answer(
          await send(api, body.title.slice(0, 110), pdf),
          false,
          true,
        );
      }

      if (!rpc) {
        await api.listRefs();
        return json({
          text: "Cloud connection verified.",
          isError: false,
          linked: true,
          keyInfo: await keyInfo(env, uid),
        });
      }
      if (body.method !== "tools/call")
        return json({
          jsonrpc: "2.0",
          id: body.id,
          error: { code: -32601, message: "Method not found" },
        });
      if (name === "send_pdf_file") {
        let pdf;
        stage = "PDF download";
        try {
          pdf = await fetchPdf(checkFileArgs(a));
        } catch (e) {
          if (e instanceof FileError) return answer(e.message, true);
          throw e;
        }
        stage = "upload";
        return answer(await send(api, a.title.trim(), pdf));
      }
      return reply(await invoke(api, name, a));
    } catch (e) {
      if (Number(e.status) === 429)
        return answer(
          "Rate limited. Wait a few minutes before checking your library again.",
          true,
        );
      const reason = String(e.message).includes("subrequests")
        ? "request limit"
        : (e.name || "Error").replace(/[^a-zA-Z]/g, "").slice(0, 30) +
          " " +
          (Number(e.status) || "");
      return answer(
        "Failed during " +
          stage +
          " (" +
          reason +
          ")" +
          ". " +
          (stage === "upload"
            ? "Check the library before retrying."
            : stage === "pairing"
              ? "Generate another code and try again."
              : "Check your connection and try again."),
        true,
      );
    }
  },
};
