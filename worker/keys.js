// Personal keys for the /remote endpoint. Only a SHA-256 digest of each key is
// stored, one key per account, and keys expire after 90 days.
export const KEY_DAYS = 90;
const DAY = 86400000;

const hex = (buf) =>
  [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");

export const digest = async (key) =>
  hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key)));

async function table(db) {
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS remote_keys (digest TEXT PRIMARY KEY, uid TEXT NOT NULL UNIQUE, writes INTEGER NOT NULL, created INTEGER NOT NULL)",
    )
    .run();
}

// Reads the key from the Authorization or X-Remarkable-Key header. Keys in
// the URL are ignored on purpose so they do not end up in logs.
export function keyFrom(req) {
  const auth = req.headers.get("authorization") || "",
    key = /^Bearer\s+(\S+)$/i.exec(auth)?.[1] || req.headers.get("x-remarkable-key");
  return key && /^rm1_[A-Za-z0-9_-]{43}$/.test(key) ? key : null;
}

export async function findKey(env, key, now = Date.now()) {
  if (!key || !env.DB) return null;
  await table(env.DB);
  const row = await env.DB
    .prepare("SELECT uid, writes, created FROM remote_keys WHERE digest=?")
    .bind(await digest(key))
    .first();
  if (!row || now > Number(row.created) + KEY_DAYS * DAY) return null;
  return { uid: row.uid, writes: Boolean(row.writes) };
}

export async function createKey(env, uid, writes, now = Date.now()) {
  const raw = crypto.getRandomValues(new Uint8Array(32)),
    key =
      "rm1_" +
      btoa(String.fromCharCode(...raw))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
  await table(env.DB);
  await env.DB.prepare("DELETE FROM remote_keys WHERE uid=?").bind(uid).run();
  await env.DB
    .prepare("INSERT INTO remote_keys VALUES (?,?,?,?)")
    .bind(await digest(key), uid, writes ? 1 : 0, now)
    .run();
  return { key, writes, expires: new Date(now + KEY_DAYS * DAY).toISOString().slice(0, 10) };
}

export async function keyInfo(env, uid, now = Date.now()) {
  await table(env.DB);
  const row = await env.DB
    .prepare("SELECT writes, created FROM remote_keys WHERE uid=?")
    .bind(uid)
    .first();
  if (!row) return null;
  const end = Number(row.created) + KEY_DAYS * DAY;
  return {
    writes: Boolean(row.writes),
    expires: new Date(end).toISOString().slice(0, 10),
    expired: now > end,
  };
}

export async function deleteKeys(env, uid) {
  await table(env.DB);
  await env.DB.prepare("DELETE FROM remote_keys WHERE uid=?").bind(uid).run();
}
